import { Hono, type Context } from "hono";
import { createApi } from "./api";
import { readConfig, type Environment } from "./config";
import { createContent, type Content } from "./content";
import { createDirectus } from "./directus";
import { buildRss, buildSitemap } from "./feeds";
import { describePage, renderShell } from "./html";

export interface AppOptions {
  env: Environment;
  /** Returns the built index.html. */
  loadShell: (request: Request) => Promise<string>;
}

const SHARED_CACHE = { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=600" };
const PRIVATE = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

/** The whole server: API, feeds and page HTML. Runs anywhere that speaks fetch. */
export function createApp({ env, loadShell }: AppOptions) {
  const config = readConfig(env);
  const directus = createDirectus(config);
  const content = createContent(directus);
  const app = new Hono();
  const originOf = (c: Context) => config.siteUrl || new URL(c.req.url).origin;

  app.route("/api/v1", createApi(config, directus, content));
  app.all("/api/*", (c) =>
    c.json({ error: { code: "not_found", message: "There is nothing at this address." } }, 404, {
      "Cache-Control": "no-store",
    }),
  );

  const textFile = (type: string, build: (content: Content, origin: string) => Promise<string>) => async (c: Context) => {
    try {
      const body = await build(content, originOf(c));
      return c.body(body, 200, { ...SHARED_CACHE, "Content-Type": `${type}; charset=utf-8` });
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      return c.text("Temporarily unavailable", 503, { "Retry-After": "60" });
    }
  };
  app.get("/sitemap.xml", textFile("application/xml", buildSitemap));
  app.get("/rss.xml", textFile("application/rss+xml", buildRss));
  app.get(
    "/robots.txt",
    textFile("text/plain", async (source, origin) => {
      const { searchIndexing } = await source.getSite();
      if (!searchIndexing) return "User-agent: *\nDisallow: /\n";
      return [
        "User-agent: *",
        "Allow: /api/v1/media/",
        "Disallow: /api/",
        "Disallow: /preview/",
        `Sitemap: ${origin}/sitemap.xml`,
        "",
      ].join("\n");
    }),
  );

  app.get("*", async (c) => {
    const path = new URL(c.req.url).pathname.replace(/\/+$/, "") || "/";
    const shell = await loadShell(c.req.raw);
    try {
      const target = await content.findRedirect(path);
      if (target) return c.redirect(target, 301);
      const [site, page] = await Promise.all([content.getSite(), describePage(path, content)]);
      return c.html(renderShell(shell, site, page, originOf(c)), page.status, {
        ...(path.startsWith("/preview/") ? PRIVATE : SHARED_CACHE),
        "X-Content-Type-Options": "nosniff",
      });
    } catch (error) {
      // The app still loads and shows its own "temporarily unavailable" message.
      console.error(error instanceof Error ? error.message : error);
      return c.html(shell, 503, { "Cache-Control": "no-store", "Retry-After": "60" });
    }
  });

  return app;
}
