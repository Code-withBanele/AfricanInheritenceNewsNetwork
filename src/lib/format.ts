import type { ArticleSummary } from "@/types/api";

export function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Johannesburg",
  });
}

/** "Zola Pinda — 4 September 2026 — 12 min read", skipping anything missing. */
export function byline(article: ArticleSummary, { author = true } = {}): string {
  return [
    author && article.author?.name,
    formatDate(article.publishedAt),
    article.readingMinutes && `${article.readingMinutes} min read`,
  ]
    .filter(Boolean)
    .join(" — ");
}

/** Today's date for the masthead, e.g. "Monday, 14 December 2026". */
export const formatDay = () =>
  new Date().toLocaleDateString("en-ZA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Johannesburg",
  });
