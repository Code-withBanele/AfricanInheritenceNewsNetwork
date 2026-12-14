import type { ArticleSummary } from "../src/types/api";
import { escapeHtml } from "./blocks";
import type { Content } from "./content";

async function allArticles(content: Content): Promise<ArticleSummary[]> {
  const first = await content.listArticles({ page: 1, limit: 50 });
  const articles = [...first.data];
  for (let page = 2; articles.length < first.meta.total; page += 1) {
    const next = await content.listArticles({ page, limit: 50 });
    if (!next.data.length) break;
    articles.push(...next.data);
  }
  return articles;
}

export async function buildSitemap(content: Content, origin: string): Promise<string> {
  const [articles, categories, series, pages] = await Promise.all([
    allArticles(content),
    content.listCategories(),
    content.listSeries(),
    content.listPages(),
  ]);
  const paths = [
    "/",
    "/articles",
    "/categories",
    "/feedback",
    ...pages.map((page) => `/${page.slug}`),
    ...categories.map((category) => `/categories/${category.slug}`),
    ...series.map((item) => item.path),
  ];
  const entry = (path: string, date: string | null = null) => {
    const modified = date ? `<lastmod>${new Date(date).toISOString()}</lastmod>` : "";
    return `  <url><loc>${escapeHtml(origin + path)}</loc>${modified}</url>`;
  };
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((path) => entry(path)),
    ...articles.map((article) => entry(article.path, article.publishedAt)),
    "</urlset>",
    "",
  ].join("\n");
}

export async function buildRss(content: Content, origin: string): Promise<string> {
  const [site, articles] = await Promise.all([content.getSite(), content.listArticles({ page: 1, limit: 30 })]);
  const item = (article: ArticleSummary) => {
    const url = escapeHtml(origin + article.path);
    const date = article.publishedAt ? `<pubDate>${new Date(article.publishedAt).toUTCString()}</pubDate>` : "";
    return (
      `    <item><title>${escapeHtml(article.title)}</title><link>${url}</link><guid>${url}</guid>` +
      `<description>${escapeHtml(article.excerpt)}</description>${date}</item>`
    );
  };
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    `    <title>${escapeHtml(site.name)}</title>`,
    `    <link>${escapeHtml(origin)}</link>`,
    `    <description>${escapeHtml(site.description)}</description>`,
    ...articles.data.map(item),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
