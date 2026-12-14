import type { Article, Seo, Site } from "../src/types/api";
import { escapeHtml } from "./blocks";
import type { Content } from "./content";

export interface PageDetails {
  status: 200 | 404;
  seo: Partial<Seo>;
  canonical: string;
  indexable: boolean;
  article?: Article;
}

const STATIC_TITLES: Record<string, string> = {
  "/": "",
  "/articles": "All Articles",
  "/categories": "Categories",
  "/search": "Search",
  "/feedback": "Feedback",
  "/sitemap": "Sitemap",
};

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/** Works out the title, description and status of a page before any JavaScript runs. */
export async function describePage(path: string, content: Content): Promise<PageDetails> {
  const found = (seo: Partial<Seo>, canonical = path, extra: Partial<PageDetails> = {}): PageDetails => ({
    status: 200,
    seo,
    canonical,
    indexable: true,
    ...extra,
  });
  const missing: PageDetails = { status: 404, seo: { title: "Page not found" }, canonical: path, indexable: false };

  if (path in STATIC_TITLES) return found({ title: STATIC_TITLES[path] }, path, { indexable: path !== "/search" });

  const [first, second, third, ...rest] = path.slice(1).split("/").map(safeDecode);
  if (!first || rest.length) return missing;

  const describeArticle = async (slug: string) => {
    const article = await content.getArticle(slug);
    if (!article) return missing;
    return found(article.seo, article.path, { indexable: article.status === "published", article });
  };
  const describeSeries = async (slug: string) => {
    const series = await content.getSeries(slug);
    if (!series) return missing;
    const { title, description, image } = series;
    return found({ title, description, image: image?.src ?? null }, series.path);
  };
  const describeCategory = async (slug: string) => {
    const category = (await content.listCategories()).find((item) => item.slug === slug);
    return category ? found({ title: category.name, description: category.description }) : missing;
  };

  const describeAuthor = async (slug: string) => {
    const author = await content.getAuthor(slug);
    return author ? found({ title: author.name, description: author.bio[0], image: author.photo?.src ?? null }) : missing;
  };

  if (first === "preview") return found({ title: "Preview" }, path, { indexable: false });
  if (first === "series" && second) return third ? describeArticle(third) : describeSeries(second);
  if (third) return missing;
  if (first === "manona-trilogy") return second ? describeArticle(second) : describeSeries(first);
  if (first === "articles" && second) return describeArticle(second);
  if (first === "categories" && second) return describeCategory(second);
  if (first === "authors" && second) return describeAuthor(second);
  if (second) return missing;

  const page = await content.getPage(first);
  return page ? found(page.seo) : missing;
}

const jsonForScript = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

function structuredData(article: Article, site: Site, url: string, image: string | null) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    mainEntityOfPage: url,
    ...(image && { image: [image] }),
    ...(article.author && { author: { "@type": "Person", name: article.author.name } }),
    publisher: { "@type": "Organization", name: site.name },
  };
}

const BUILD_TIME_META = /\s*<meta (?:name="(?:description|robots|twitter:[a-z]+)"|property="og:[a-z_]+")[^>]*>/gi;

/** Adds the theme and page details to the built index.html. */
export function renderShell(shell: string, site: Site, page: PageDetails, origin: string): string {
  const absolute = (value: string) => (value.startsWith("/") ? origin + value : value);
  const meta = (key: "name" | "property", name: string, value: string) =>
    `<meta ${key}="${name}" content="${escapeHtml(value)}" />`;

  const title = page.seo.title ? `${page.seo.title} | ${site.name}` : site.name;
  const description = (page.seo.description || site.description).slice(0, 300);
  const url = absolute(page.canonical);
  const imagePath = page.seo.image || site.socialImage;
  const image = imagePath ? absolute(imagePath) : null;

  const head = [
    `<title>${escapeHtml(title)}</title>`,
    meta("name", "description", description),
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    meta("property", "og:site_name", site.name),
    meta("property", "og:type", page.article ? "article" : "website"),
    meta("property", "og:title", page.seo.title || site.name),
    meta("property", "og:description", description),
    meta("property", "og:url", url),
    meta("name", "twitter:card", image ? "summary_large_image" : "summary"),
    `<link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.name)}" href="/rss.xml" />`,
    `<link id="ahnn-fonts" rel="stylesheet" href="${escapeHtml(site.theme.fontsUrl)}" />`,
    `<style id="ahnn-theme">${site.theme.css}</style>`,
  ];
  if (image) head.push(meta("property", "og:image", image));
  if (!site.searchIndexing || !page.indexable) head.push(meta("name", "robots", "noindex, nofollow"));
  if (page.article?.status === "published") {
    const data = jsonForScript(structuredData(page.article, site, url, image));
    head.push(`<script type="application/ld+json">${data}</script>`);
  }

  return shell
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(BUILD_TIME_META, "")
    .replace("</head>", () => `  ${head.join("\n    ")}\n  </head>`);
}
