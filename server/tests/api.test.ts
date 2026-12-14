import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createApp } from "../app";
import { sanitiseInline, toBlocks } from "../blocks";
import { buildTheme } from "../theme";

const row = {
  id: "1", slug: "secret-story", title: "Secret", subtitle: null, excerpt: "Teaser", status: "coming_soon",
  published_at: null, reading_minutes: null, featured: false, hero_image: null, hero_alt: null, hero_image_url: null,
  category: null, author: null, series: null, series_position: null, seo_title: null, seo_description: null,
  social_image: null, related_articles: [],
  content: { blocks: [{ type: "paragraph", data: { text: "UNRELEASED TEXT" } }] },
};

let requests: { url: URL; init?: RequestInit }[] = [];
let online = true;

beforeEach(() => {
  requests = [];
  online = true;
  globalThis.fetch = (async (input: string, init?: RequestInit) => {
    if (!online) throw new TypeError("connection refused");
    const url = new URL(input);
    requests.push({ url, init });
    const isArticle = url.pathname === "/items/articles" && !url.searchParams.has("groupBy");
    const isSingleton = /site_settings|homepage/.test(url.pathname);
    return Response.json({ data: isArticle ? [row] : isSingleton ? {} : [], meta: { filter_count: 1 } });
  }) as typeof fetch;
});

const createTestApp = () =>
  createApp({
    env: { DIRECTUS_URL: "http://cms.test", DIRECTUS_TOKEN: "cms-token", PREVIEW_SECRET: "preview-secret" },
    loadShell: async () => "<html><head><title>x</title></head><body></body></html>",
  });
const post = (body: object, headers: Record<string, string> = {}) =>
  ({ method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

test("every public article query is limited to published or announced stories", async () => {
  const app = createTestApp();
  for (const path of ["/home", "/articles", "/articles/secret-story", "/search?q=a", "/series", "/categories", "/site"]) {
    await app.request(`/api/v1${path}`);
  }
  await app.request("/sitemap.xml");
  await app.request("/rss.xml");
  const queries = requests.filter(({ url }) => url.pathname === "/items/articles");
  assert.ok(queries.length >= 5);
  for (const { url } of queries) {
    const filter = url.searchParams.get("filter") ?? "";
    assert.match(filter, /"status":\{"_eq":"published"\}/);
    assert.match(filter, /"published_at":\{"_lte":"\$NOW"\}/);
  }
});

test("a coming soon story never includes its text, in the API or the page", async () => {
  const app = createTestApp();
  const api = await app.request("/api/v1/articles/secret-story");
  const body = await api.text();
  assert.equal(api.status, 200);
  assert.ok(!body.includes("UNRELEASED"));
  assert.deepEqual(JSON.parse(body).data.blocks, []);
  assert.ok(!(await (await app.request("/articles/secret-story")).text()).includes("UNRELEASED"));
});

test("previews need the right token and are never cached", async () => {
  const app = createTestApp();
  const path = "/api/v1/preview/articles/secret-story";
  assert.equal((await app.request(path)).status, 401);
  assert.equal((await app.request(path, { headers: { "X-Preview-Token": "wrong" } })).status, 401);
  const allowed = await app.request(path, { headers: { "X-Preview-Token": "preview-secret" } });
  assert.equal(allowed.status, 200);
  assert.match(allowed.headers.get("Cache-Control") ?? "", /no-store/);
  assert.ok((await allowed.text()).includes("UNRELEASED"));
});

test("feedback is checked before it is saved", async () => {
  const app = createTestApp();
  const good = { type: "general", message: "Hello", email: "" };
  assert.equal((await app.request("/api/v1/feedback", post({ ...good, message: " " }))).status, 400);
  assert.equal((await app.request("/api/v1/feedback", post({ ...good, email: "nope" }))).status, 400);
  assert.equal((await app.request("/api/v1/feedback", post({ ...good, type: "admin" }))).status, 400);
  assert.equal((await app.request("/api/v1/feedback", post(good, { Origin: "https://evil.test" }))).status, 403);
  assert.equal((await app.request("/api/v1/feedback", post(good, { Origin: "null" }))).status, 403);
  assert.equal((await app.request("/api/v1/feedback", post({ ...good, website: "spam" }))).status, 201);
  assert.equal(requests.length, 0, "nothing rejected should reach the CMS");
  for (let sent = 0; sent < 5; sent += 1) {
    assert.equal((await app.request("/api/v1/feedback", post(good))).status, 201);
  }
  assert.equal((await app.request("/api/v1/feedback", post(good))).status, 429);
});

test("the site stays up when the CMS is down", async () => {
  const app = createTestApp();
  online = false;
  const api = await app.request("/api/v1/home");
  assert.equal(api.status, 503);
  assert.ok(!(await api.text()).includes("cms.test"), "errors must not reveal the CMS address");
  assert.equal((await app.request("/")).status, 503);
});

test("a CMS address without https:// still works", async () => {
  const app = createApp({ env: { DIRECTUS_URL: "cms.test/", DIRECTUS_TOKEN: "cms-token" }, loadShell: async () => "" });
  assert.equal((await app.request("/api/v1/health")).status, 200);
  assert.equal(requests[0]?.url.origin, "https://cms.test");
});

test("the health check names the setting that is wrong", async () => {
  const reasonFor = async (env: Record<string, string>) => {
    const response = await createApp({ env, loadShell: async () => "" }).request("/api/v1/health");
    assert.equal(response.status, 503);
    return ((await response.json()) as { reason: string }).reason;
  };
  const env = { DIRECTUS_URL: "https://cms.test", DIRECTUS_TOKEN: "cms-token" };
  assert.equal(await reasonFor({ DIRECTUS_TOKEN: "cms-token" }), "url_missing");
  assert.equal(await reasonFor({ DIRECTUS_URL: "https://cms.test" }), "token_missing");
  online = false;
  assert.equal(await reasonFor(env), "unreachable");
  globalThis.fetch = (async () => Response.json({}, { status: 401 })) as typeof fetch;
  assert.equal(await reasonFor(env), "token_rejected");
});

test("bad image and paging requests are refused", async () => {
  const app = createTestApp();
  assert.equal((await app.request("/api/v1/media/not-an-id")).status, 404);
  assert.equal((await app.request("/api/v1/media/00000000-0000-4000-8000-000000000000?w=99999")).status, 400);
  assert.equal((await app.request("/api/v1/articles?page=0")).status, 400);
  assert.equal((await app.request("/api/v1/nothing")).status, 404);
});

test("unsafe markup is removed from stories", () => {
  assert.equal(sanitiseInline('<b onclick="x()">Hi</b>'), "<b>Hi</b>");
  assert.equal(sanitiseInline("<script>alert(1)</script>"), "alert(1)");
  assert.equal(sanitiseInline("<img src=x onerror=alert(1)>ok"), "ok");
  assert.equal(sanitiseInline('<a href="javascript:alert(1)">x</a>'), "x");
  assert.equal(sanitiseInline('<a href="/about" onmouseover="x">x</a>'), '<a href="/about">x</a>');
  assert.equal(sanitiseInline("<<b>script>"), "&lt;<b>script&gt;");
  assert.equal(sanitiseInline("Tom & Jerry &amp; 1 < 2"), "Tom &amp; Jerry &amp; 1 &lt; 2");
  assert.deepEqual(toBlocks({ blocks: [{ type: "raw", data: { html: "<script>" } }, null] }), []);
  assert.deepEqual(toBlocks("nonsense"), []);
});

test("a theme can only contain colours and known fonts", () => {
  const { css, fontsUrl } = buildTheme({ light_accent: "red;}</style><script>", light_text: "#123456", heading_font: "</style>" });
  assert.ok(!css.includes("<"));
  assert.ok(css.includes("--ahnn-text:#123456"));
  assert.ok(fontsUrl.startsWith("https://fonts.googleapis.com/"));
});
