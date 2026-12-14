import type { FormEvent } from "react";
import { useLoaderData, useNavigate } from "react-router";
import ArticleList from "@/components/ArticleList";
import Pagination from "@/components/Pagination";
import { usePageTitle } from "@/lib/hooks";
import type { searchLoader } from "@/lib/loaders";

export default function SearchPage() {
  const { query, results } = useLoaderData<typeof searchLoader>();
  const navigate = useNavigate();
  usePageTitle(query ? `Search: ${query}` : "Search");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    void navigate(next ? `/search?q=${encodeURIComponent(next)}` : "/search");
  }

  return (
    <div className="bg-paper">
      <div className="page-container pt-8 md:pt-12 pb-20">
        <h1 className="text-muted text-xs font-semibold mb-6 font-sans">Search</h1>
        <form role="search" onSubmit={handleSubmit} className="mb-12 md:mb-16">
          <div className="border-b-2 border-ink focus-within:border-accent flex items-center gap-4 transition-colors duration-200">
            <input
              key={query}
              type="search"
              name="q"
              defaultValue={query}
              maxLength={100}
              aria-label="Search the archive"
              placeholder="Search articles, authors, topics…"
              className="font-serif min-w-0 flex-1 bg-transparent text-2xl md:text-4xl py-4 outline-none placeholder:text-faint text-ink"
            />
            <button type="submit" className="flex-shrink-0 text-accent hover:text-ink transition-colors duration-200" aria-label="Search">
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
              </svg>
            </button>
          </div>
        </form>

        {results ? (
          <>
            <p role="status" className="text-muted text-sm font-sans">
              {results.meta.total === 0
                ? `No results for “${query}”. Try a shorter word, a category or an author.`
                : `${results.meta.total} result${results.meta.total !== 1 ? "s" : ""} for “${query}”`}
            </p>
            <ArticleList articles={results.data} />
            <Pagination meta={results.meta} />
          </>
        ) : (
          <p className="text-faint text-base font-sans py-12">Search the archive by title, subject or author.</p>
        )}
      </div>
    </div>
  );
}
