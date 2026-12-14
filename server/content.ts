import { articlePath, seriesPath } from "../src/lib/paths";
import type {
  Article,
  ArticleSummary,
  AuthorProfile,
  Category,
  Homepage,
  NavigationLink,
  Page,
  Paginated,
  Reference,
  Series,
  Site,
  TeamMember,
} from "../src/types/api";
import { mediaUrl, readingMinutes, toBlocks, toImage } from "./blocks";
import type { Directus } from "./directus";
import { buildTheme, THEME_FIELDS, type ThemeRow } from "./theme";

// ── What the public may see ────────────────────────────────────────────────
// Every public article query goes through one of these two filters.
const PUBLISHED = { _and: [{ status: { _eq: "published" } }, { published_at: { _lte: "$NOW" } }] };
const PUBLISHED_OR_ANNOUNCED = { _or: [PUBLISHED, { status: { _eq: "coming_soon" } }] };
const both = (...filters: object[]) => ({ _and: filters });

// ── Directus rows ──────────────────────────────────────────────────────────
interface HeroRow {
  hero_image: string | null;
  hero_alt: string | null;
  hero_image_url: string | null;
}

interface SeoRow {
  seo_title: string | null;
  seo_description: string | null;
  social_image: string | null;
}

interface ArticleRow extends HeroRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  status: string;
  published_at: string | null;
  reading_minutes: number | null;
  featured: boolean;
  category: Reference | null;
  author: Reference | null;
  series: { slug: string; title: string } | null;
  series_position: number | null;
}

interface FullArticleRow extends ArticleRow, SeoRow {
  content: unknown;
  related_articles: { related_articles_id: string | null }[];
}

interface SeriesRow extends HeroRow {
  slug: string;
  title: string;
  description: string | null;
}

interface AuthorRow extends Reference {
  role_title: string | null;
  bio: string | null;
  photo: string | null;
}

interface PageRow extends SeoRow {
  slug: string;
  layout: string;
  title: string;
  eyebrow: string | null;
  tagline: string | null;
  lead: string | null;
  content: unknown;
  show_team: boolean;
  team_intro: string | null;
}

interface SettingsRow {
  site_name: string | null;
  short_name: string | null;
  description: string | null;
  logo: string | null;
  social_image: string | null;
  search_indexing: boolean;
  social_links: { label?: string; url?: string }[] | null;
  active_theme: ThemeRow | null;
}

interface HomepageRow {
  hero_type: string;
  hero_label: string | null;
  hero_series: { slug: string } | null;
  hero_article: { slug: string } | null;
  show_featured: boolean;
  featured_heading: string | null;
  featured_count: number | null;
  show_recent: boolean;
  recent_heading: string | null;
  recent_count: number | null;
  show_series: boolean;
  series_heading: string | null;
  show_categories: boolean;
  categories_heading: string | null;
}

const HERO = ["hero_image", "hero_alt", "hero_image_url"];
const SEO = ["seo_title", "seo_description", "social_image"];
const AUTHOR = ["slug", "name", "role_title", "bio", "photo"];
const NEWEST = ["-published_at", "title"];
const SUMMARY = [
  "id",
  "slug",
  "title",
  "subtitle",
  "excerpt",
  "status",
  "published_at",
  "reading_minutes",
  "featured",
  ...HERO,
  "category.slug",
  "category.name",
  "author.slug",
  "author.name",
  "series.slug",
  "series.title",
  "series_position",
];

// ── Mapping ────────────────────────────────────────────────────────────────
const heroOf = (row: HeroRow, title: string) => toImage(row.hero_image, row.hero_image_url, row.hero_alt || title);

function toSummary(row: ArticleRow): ArticleSummary {
  return {
    slug: row.slug,
    path: articlePath(row.slug),
    title: row.title,
    subtitle: row.subtitle ?? "",
    excerpt: row.excerpt ?? "",
    status: row.status === "coming_soon" ? "coming_soon" : "published",
    publishedAt: row.published_at,
    readingMinutes: row.reading_minutes,
    featured: row.featured,
    image: heroOf(row, row.title),
    category: row.category,
    author: row.author,
    series: row.series && { ...row.series, path: seriesPath(row.series.slug), position: row.series_position },
  };
}

const toMember = (row: AuthorRow): TeamMember => ({
  slug: row.slug,
  name: row.name,
  role: row.role_title ?? "",
  bio: (row.bio ?? "")
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean),
  photo: toImage(row.photo, null, row.name),
});

const isSafeLink = (url: string) => /^(https?:\/\/|mailto:|\/(?!\/))/i.test(url);

export interface ArticleQuery {
  page: number;
  limit: number;
  category?: string;
  series?: string;
  author?: string;
  search?: string;
  featured?: boolean;
  /** Only stories that are not part of a series. */
  standalone?: boolean;
}

export function createContent(directus: Directus) {
  /** Fills in reading times editors left blank. */
  async function summarise(rows: ArticleRow[]): Promise<ArticleSummary[]> {
    const blank = rows.filter((row) => !row.reading_minutes && row.status === "published").map((row) => row.id);
    const minutes = new Map<string, number>();
    if (blank.length) {
      const bodies = await directus.items<{ id: string; content: unknown }>("articles", {
        fields: ["id", "content"],
        filter: both(PUBLISHED, { id: { _in: blank } }),
      });
      for (const body of bodies) minutes.set(body.id, readingMinutes(toBlocks(body.content)));
    }
    return rows.map((row) => toSummary({ ...row, reading_minutes: row.reading_minutes ?? minutes.get(row.id) ?? null }));
  }

  async function listArticles(query: ArticleQuery): Promise<Paginated<ArticleSummary>> {
    const filters: object[] = [PUBLISHED];
    if (query.category) filters.push({ category: { slug: { _eq: query.category } } });
    if (query.series) filters.push({ series: { slug: { _eq: query.series } } });
    if (query.author) filters.push({ author: { slug: { _eq: query.author } } });
    if (query.featured) filters.push({ featured: { _eq: true } });
    if (query.standalone) filters.push({ series: { _null: true } });
    if (query.search) {
      const contains = { _icontains: query.search };
      filters.push({
        _or: [
          { title: contains },
          { subtitle: contains },
          { excerpt: contains },
          { category: { name: contains } },
          { author: { name: contains } },
        ],
      });
    }
    const { rows, total } = await directus.page<ArticleRow>("articles", {
      fields: SUMMARY,
      filter: both(...filters),
      sort: NEWEST,
      limit: query.limit,
      page: query.page,
    });
    return { data: await summarise(rows), meta: { page: query.page, limit: query.limit, total } };
  }

  async function partsOf(seriesSlug: string): Promise<ArticleSummary[]> {
    const rows = await directus.items<ArticleRow>("articles", {
      fields: SUMMARY,
      filter: both(PUBLISHED_OR_ANNOUNCED, { series: { slug: { _eq: seriesSlug } } }),
      sort: ["series_position", "published_at"],
    });
    return summarise(rows);
  }

  async function toSeries(row: SeriesRow): Promise<Series> {
    return {
      slug: row.slug,
      path: seriesPath(row.slug),
      title: row.title,
      description: row.description ?? "",
      image: heroOf(row, row.title),
      parts: await partsOf(row.slug),
    };
  }

  const seriesRows = (filter?: object) =>
    directus.items<SeriesRow>("series", {
      fields: ["slug", "title", "description", ...HERO],
      sort: ["sort", "title"],
      filter,
    });

  async function listSeries(): Promise<Series[]> {
    return Promise.all((await seriesRows()).map(toSeries));
  }

  async function getSeries(slug: string): Promise<Series | null> {
    const [row] = await seriesRows({ slug: { _eq: slug } });
    return row ? toSeries(row) : null;
  }

  async function getArticle(slug: string, { preview = false } = {}): Promise<Article | null> {
    const matches = { slug: { _eq: slug } };
    const [row] = await directus.items<FullArticleRow>(
      "articles",
      {
        fields: [...SUMMARY, ...SEO, "content", "related_articles.related_articles_id"],
        filter: preview ? matches : both(PUBLISHED_OR_ANNOUNCED, matches),
        limit: 1,
      },
      { fresh: preview },
    );
    if (!row) return null;

    // An announced story shows its title and teaser only. The text never leaves the server.
    const blocks = row.status === "coming_soon" && !preview ? [] : toBlocks(row.content);
    const relatedIds = row.related_articles.map((link) => link.related_articles_id).filter((id) => id !== null);
    const [related, seriesParts] = await Promise.all([
      relatedIds.length
        ? directus
            .items<ArticleRow>("articles", {
              fields: SUMMARY,
              filter: both(PUBLISHED_OR_ANNOUNCED, { id: { _in: relatedIds } }),
            })
            .then(summarise)
        : [],
      row.series ? partsOf(row.series.slug) : [],
    ]);
    const summary = toSummary(row);
    return {
      ...summary,
      readingMinutes: summary.readingMinutes ?? (blocks.length ? readingMinutes(blocks) : null),
      blocks,
      related: related.slice(0, 3),
      seriesParts,
      seo: {
        title: row.seo_title || row.title,
        description: row.seo_description || row.excerpt || "",
        image: row.social_image ? mediaUrl(row.social_image) : (summary.image?.src ?? null),
      },
    };
  }

  /** Categories with at least one published story. */
  async function listCategories(): Promise<Category[]> {
    const [rows, counts] = await Promise.all([
      directus.items<Reference & { id: string; description: string | null }>("categories", {
        fields: ["id", "slug", "name", "description"],
        sort: ["name"],
      }),
      directus.items<{ category: string | null; count: { id: string | number } }>("articles", {
        filter: PUBLISHED,
        groupBy: ["category"],
        aggregate: { count: "id" },
      }),
    ]);
    const totals = new Map(counts.map((row) => [row.category, Number(row.count.id)]));
    return rows
      .map((row) => ({
        slug: row.slug,
        name: row.name,
        description: row.description ?? "",
        articleCount: totals.get(row.id) ?? 0,
      }))
      .filter((category) => category.articleCount > 0);
  }

  async function getAuthor(slug: string): Promise<AuthorProfile | null> {
    const [row] = await directus.items<AuthorRow>("authors", {
      fields: AUTHOR,
      filter: { slug: { _eq: slug } },
      limit: 1,
    });
    if (!row) return null;
    const articles = await listArticles({ page: 1, limit: 50, author: slug });
    return { ...toMember(row), articles: articles.data };
  }

  async function getPage(slug: string): Promise<Page | null> {
    const [row] = await directus.items<PageRow>("pages", {
      fields: ["slug", "layout", "title", "eyebrow", "tagline", "lead", "content", "show_team", "team_intro", ...SEO],
      filter: both({ status: { _eq: "published" } }, { slug: { _eq: slug } }),
      limit: 1,
    });
    if (!row) return null;
    const team = row.show_team
      ? await directus.items<AuthorRow>("authors", {
          fields: AUTHOR,
          filter: { show_in_team: { _eq: true } },
          sort: ["sort", "name"],
        })
      : [];
    return {
      slug: row.slug,
      layout: row.layout === "feature" ? "feature" : "standard",
      title: row.title,
      eyebrow: row.eyebrow ?? "",
      tagline: row.tagline ?? "",
      lead: row.lead ?? "",
      blocks: toBlocks(row.content),
      teamIntro: row.team_intro ?? "",
      team: team.map(toMember),
      seo: {
        title: row.seo_title || row.title,
        description: row.seo_description || row.lead || "",
        image: row.social_image ? mediaUrl(row.social_image) : null,
      },
    };
  }

  const listPages = () =>
    directus.items<{ slug: string; title: string }>("pages", {
      fields: ["slug", "title"],
      filter: { status: { _eq: "published" } },
      sort: ["title"],
    });

  async function getSite(): Promise<Site> {
    const [settings, links, categories] = await Promise.all([
      directus.singleton<SettingsRow>("site_settings", [
        "site_name",
        "short_name",
        "description",
        "logo",
        "social_image",
        "search_indexing",
        "social_links",
        ...THEME_FIELDS.map((field) => `active_theme.${field}`),
      ]),
      directus.items<NavigationLink & { location: string }>("navigation", {
        fields: ["label", "url", "location"],
        filter: { enabled: { _eq: true } },
        sort: ["sort"],
      }),
      listCategories(),
    ]);
    const name = settings.site_name || "African Heritage News Network";
    const linksAt = (location: string) =>
      links
        .filter((link) => link.location === location && isSafeLink(link.url))
        .map(({ label, url }) => ({ label, url }));
    return {
      name,
      shortName: settings.short_name || name,
      description: settings.description ?? "",
      logo: toImage(settings.logo, null, name),
      socialImage: settings.social_image ? mediaUrl(settings.social_image) : null,
      searchIndexing: settings.search_indexing === true,
      socialLinks: (settings.social_links ?? []).filter(
        (link): link is NavigationLink => !!link.label && !!link.url && /^https?:\/\//i.test(link.url),
      ),
      navigation: { header: linksAt("header"), footer: linksAt("footer"), legal: linksAt("legal") },
      categories,
      theme: buildTheme(settings.active_theme ?? {}),
    };
  }

  async function getPublishedSummary(slug: string): Promise<ArticleSummary | null> {
    const rows = await directus.items<ArticleRow>("articles", {
      fields: SUMMARY,
      filter: both(PUBLISHED, { slug: { _eq: slug } }),
      limit: 1,
    });
    return (await summarise(rows))[0] ?? null;
  }

  async function getHero(row: Partial<HomepageRow>, newest?: ArticleSummary): Promise<Homepage["hero"]> {
    const label = row.hero_label ?? "";
    if (row.hero_type === "none") return null;
    if (row.hero_type === "series" && row.hero_series) {
      const series = await getSeries(row.hero_series.slug);
      if (series) return { type: "series", label, series };
    }
    if (row.hero_type === "article" && row.hero_article) {
      const article = await getPublishedSummary(row.hero_article.slug);
      if (article) return { type: "article", label, article };
    }
    // The default, and the fallback when a chosen story is no longer published.
    return newest ? { type: "article", label, article: newest } : null;
  }

  async function getHomepage(): Promise<Homepage> {
    const [row, newest] = await Promise.all([
      directus.singleton<HomepageRow>("homepage", ["*", "hero_series.slug", "hero_article.slug"]),
      listArticles({ page: 1, limit: 50 }),
    ]);
    const [hero, series] = await Promise.all([
      getHero(row, newest.data[0]),
      row.show_series !== false && row.hero_type !== "series" && row.hero_series ? getSeries(row.hero_series.slug) : null,
    ]);

    // Each story appears once: the lead, then featured, then recent, then by category.
    const used = new Set(hero?.type === "article" ? [hero.article.slug] : []);
    const take = (limit: number, matches: (article: ArticleSummary) => boolean = () => true) => {
      const chosen = newest.data.filter((article) => !used.has(article.slug) && matches(article)).slice(0, limit);
      for (const article of chosen) used.add(article.slug);
      return chosen;
    };
    const count = (value: number | null | undefined, fallback: number) => Math.min(12, Math.max(1, value ?? fallback));
    const featured = row.show_featured === false ? [] : take(count(row.featured_count, 2), (article) => article.featured);
    const recent = row.show_recent === false ? [] : take(count(row.recent_count, 5));

    const groups = new Map<string, { category: Reference; articles: ArticleSummary[] }>();
    for (const article of row.show_categories === false ? [] : take(50)) {
      if (!article.category) continue;
      const group = groups.get(article.category.slug) ?? { category: article.category, articles: [] };
      if (group.articles.length < 3) group.articles.push(article);
      groups.set(article.category.slug, group);
    }

    return {
      hero,
      featured: featured.length ? { heading: row.featured_heading || "Featured", articles: featured } : null,
      recent: recent.length ? { heading: row.recent_heading || "Recent", articles: recent } : null,
      series: series?.parts.length ? { heading: row.series_heading || "The Series", series } : null,
      sections: groups.size ? { heading: row.categories_heading || "More in", groups: [...groups.values()].slice(0, 8) } : null,
    };
  }

  async function findRedirect(path: string): Promise<string | null> {
    const rows = await directus.items<{ from: string; to: string }>("redirects", { fields: ["from", "to"] });
    const match = rows.find((row) => row.from.replace(/\/+$/, "") === path);
    return match && isSafeLink(match.to) && match.to !== path ? match.to : null;
  }

  return {
    listArticles,
    getArticle,
    listCategories,
    listSeries,
    getSeries,
    getAuthor,
    listPages,
    getPage,
    getSite,
    getHomepage,
    findRedirect,
  };
}

export type Content = ReturnType<typeof createContent>;
