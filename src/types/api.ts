// The contract between the website API (./server) and the React app.

export interface Image {
  /** Either an absolute external URL or a `/api/v1/media/:id` path. */
  src: string;
  alt: string;
}

export interface Reference {
  slug: string;
  name: string;
}

export interface SeriesReference {
  slug: string;
  title: string;
  path: string;
  position: number | null;
}

export interface ArticleSummary {
  slug: string;
  path: string;
  title: string;
  subtitle: string;
  excerpt: string;
  status: "published" | "coming_soon";
  publishedAt: string | null;
  readingMinutes: number | null;
  featured: boolean;
  image: Image | null;
  category: Reference | null;
  author: Reference | null;
  series: SeriesReference | null;
}

export interface ListItem {
  html: string;
  items: ListItem[];
}

/** `html` values are sanitised by the API: inline formatting and safe links only. */
export type Block =
  | { type: "paragraph"; html: string }
  | { type: "heading"; level: 2 | 3 | 4; html: string }
  | { type: "image"; image: Image; captionHtml: string }
  | { type: "quote"; html: string; captionHtml: string }
  | { type: "list"; ordered: boolean; items: ListItem[] }
  | { type: "divider" };

export interface Seo {
  title: string;
  description: string;
  image: string | null;
}

export interface Article extends ArticleSummary {
  blocks: Block[];
  related: ArticleSummary[];
  seriesParts: ArticleSummary[];
  seo: Seo;
}

export interface Category extends Reference {
  description: string;
  articleCount: number;
}

export interface Series {
  slug: string;
  path: string;
  title: string;
  description: string;
  image: Image | null;
  parts: ArticleSummary[];
}

export interface TeamMember extends Reference {
  role: string;
  bio: string[];
  photo: Image | null;
}

export interface AuthorProfile extends TeamMember {
  articles: ArticleSummary[];
}

export interface Page {
  slug: string;
  layout: "standard" | "feature";
  title: string;
  eyebrow: string;
  tagline: string;
  lead: string;
  blocks: Block[];
  teamIntro: string;
  team: TeamMember[];
  seo: Seo;
}

export interface NavigationLink {
  label: string;
  url: string;
}

export interface Site {
  name: string;
  shortName: string;
  description: string;
  logo: Image | null;
  socialImage: string | null;
  searchIndexing: boolean;
  socialLinks: NavigationLink[];
  navigation: { header: NavigationLink[]; footer: NavigationLink[]; legal: NavigationLink[] };
  categories: Category[];
  theme: { css: string; fontsUrl: string };
}

export interface Homepage {
  hero:
    | { type: "series"; label: string; series: Series }
    | { type: "article"; label: string; article: ArticleSummary }
    | null;
  featured: { heading: string; articles: ArticleSummary[] } | null;
  recent: { heading: string; articles: ArticleSummary[] } | null;
  series: { heading: string; series: Series } | null;
  /** Remaining stories, grouped by category. */
  sections: { heading: string; groups: { category: Reference; articles: ArticleSummary[] }[] } | null;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number };
}
