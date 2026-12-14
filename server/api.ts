import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { IMAGE_WIDTHS } from "../src/lib/images";
import type { Config } from "./config";
import type { Content } from "./content";
import { CmsUnavailableError, type Directus } from "./directus";
import { createRateLimiter, parseFeedback } from "./feedback";

const DEFAULT_WIDTH = 1600;
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9][a-z0-9-]{0,200}$/i;

function fail(c: Context, status: ContentfulStatusCode, code: string, message: string) {
  c.header("Cache-Control", "no-store");
  return c.json({ error: { code, message } }, status);
}

const notFound = (c: Context) => fail(c, 404, "not_found", "There is nothing at this address.");

/** Compares hashes so the time taken reveals nothing about the secret. */
async function secretsMatch(given: string, expected: string): Promise<boolean> {
  const digest = async (value: string) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  return a.reduce((difference, byte, index) => difference | (byte ^ b[index]!), 0) === 0;
}

function positiveInteger(value: string | undefined, fallback: number, max: number): number | null {
  if (value === undefined) return fallback;
  return /^\d{1,6}$/.test(value) && Number(value) >= 1 ? Math.min(Number(value), max) : null;
}

function isOwnOrigin(c: Context, siteUrl: string): boolean {
  const origin = c.req.header("Origin");
  if (!origin) return true;
  if (origin === siteUrl) return true;
  return URL.canParse(origin) && new URL(origin).host === new URL(c.req.url).host;
}

const visitorAddress = (c: Context) =>
  c.req.header("CF-Connecting-IP") ??
  c.req.header("X-Real-IP") ??
  c.req.header("X-Forwarded-For")?.split(",")[0]?.trim() ??
  "unknown";

export function createApi(config: Config, directus: Directus, content: Content) {
  const api = new Hono();
  const allowFeedback = createRateLimiter();

  api.use(async (c, next) => {
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    if (c.req.method === "GET" && c.res.ok && !c.res.headers.has("Cache-Control")) {
      c.header("Cache-Control", "public, max-age=30, s-maxage=60, stale-while-revalidate=600");
    }
  });

  api.onError((error, c) => {
    if (error instanceof CmsUnavailableError) {
      console.error(error.message);
      return fail(c, 503, "cms_unavailable", "Content is temporarily unavailable. Please try again shortly.");
    }
    console.error(error);
    return fail(c, 500, "server_error", "Something went wrong.");
  });

  async function one<T>(c: Context, load: (slug: string) => Promise<T | null>) {
    const slug = c.req.param("slug") ?? "";
    const data = SLUG.test(slug) ? await load(slug) : null;
    return data ? c.json({ data }) : notFound(c);
  }

  async function list(c: Context, search?: string) {
    const page = positiveInteger(c.req.query("page"), 1, 100_000);
    const limit = positiveInteger(c.req.query("limit"), 20, 50);
    if (!page || !limit) return fail(c, 400, "invalid_query", "page and limit must be positive whole numbers.");
    const result = await content.listArticles({
      page,
      limit,
      search,
      category: c.req.query("category"),
      series: c.req.query("series"),
      author: c.req.query("author"),
      featured: c.req.query("featured") === "true",
      standalone: c.req.query("standalone") === "true",
    });
    return c.json(result);
  }

  // ── Reading ──────────────────────────────────────────────────────────────
  api.get("/health", async (c) => {
    c.header("Cache-Control", "no-store");
    try {
      await directus.items("categories", { fields: ["id"], limit: 1 }, { fresh: true });
    } catch (error) {
      if (!(error instanceof CmsUnavailableError)) throw error;
      console.error(error.message);
      return c.json({ status: "unavailable", reason: error.reason }, 503);
    }
    return c.json({ status: "ok" });
  });
  api.get("/site", async (c) => c.json({ data: await content.getSite() }));
  api.get("/home", async (c) => c.json({ data: await content.getHomepage() }));
  api.get("/articles", (c) => list(c));
  api.get("/articles/:slug", (c) => one(c, (slug) => content.getArticle(slug)));
  api.get("/categories", async (c) => c.json({ data: await content.listCategories() }));
  api.get("/categories/:slug", (c) =>
    one(c, async (slug) => (await content.listCategories()).find((category) => category.slug === slug) ?? null),
  );
  api.get("/series", async (c) => c.json({ data: await content.listSeries() }));
  api.get("/series/:slug", (c) => one(c, content.getSeries));
  api.get("/authors/:slug", (c) => one(c, content.getAuthor));
  api.get("/pages", async (c) => c.json({ data: await content.listPages() }));
  api.get("/pages/:slug", (c) => one(c, content.getPage));
  api.get("/search", (c) => {
    const query = (c.req.query("q") ?? "").trim();
    return query && query.length <= 100
      ? list(c, query)
      : fail(c, 400, "invalid_query", "Search for something between 1 and 100 characters long.");
  });

  // ── Draft preview ────────────────────────────────────────────────────────
  api.get("/preview/articles/:slug", async (c) => {
    const token = c.req.header("X-Preview-Token") ?? "";
    if (!config.previewSecret || !(await secretsMatch(token, config.previewSecret))) {
      return fail(c, 401, "unauthorised", "This preview link is not valid.");
    }
    c.header("Cache-Control", "private, no-store");
    return one(c, (slug) => content.getArticle(slug, { preview: true }));
  });

  // ── Images ───────────────────────────────────────────────────────────────
  api.get("/media/:id", async (c) => {
    const id = c.req.param("id");
    const width = Number(c.req.query("w") ?? DEFAULT_WIDTH);
    if (!UUID.test(id)) return notFound(c);
    if (!IMAGE_WIDTHS.includes(width)) {
      return fail(c, 400, "invalid_query", `w must be one of ${IMAGE_WIDTHS.join(", ")}.`);
    }
    const file = await directus.asset(id, width);
    const type = file.headers.get("Content-Type") ?? "";
    if (!file.ok || !type.startsWith("image/")) {
      await file.body?.cancel();
      if (file.status >= 500) throw new CmsUnavailableError(`Directus answered ${file.status} for an image.`, "cms_error");
      return notFound(c);
    }
    return new Response(file.body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800",
        // Stops an uploaded SVG from running scripts on the site's own address.
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  });

  // ── Reader feedback ──────────────────────────────────────────────────────
  api.post(
    "/feedback",
    bodyLimit({ maxSize: 32 * 1024, onError: (c) => fail(c, 413, "too_large", "That message is too long.") }),
    async (c) => {
      c.header("Cache-Control", "no-store");
      if (!isOwnOrigin(c, config.siteUrl)) {
        return fail(c, 403, "forbidden", "Feedback can only be sent from the AHNN website.");
      }
      const result = parseFeedback(await c.req.json().catch(() => null));
      if ("error" in result) return fail(c, 400, "invalid_feedback", result.error);
      if ("spam" in result) return c.json({ data: { received: true } }, 201);
      if (!allowFeedback(visitorAddress(c))) {
        return fail(c, 429, "too_many_requests", "You have sent several messages. Please try again in a few minutes.");
      }
      await directus.create("feedback", result.feedback);
      return c.json({ data: { received: true } }, 201);
    },
  );

  return api;
}
