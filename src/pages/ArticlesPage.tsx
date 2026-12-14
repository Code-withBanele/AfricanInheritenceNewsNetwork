import { Link, useLoaderData } from "react-router";
import ArticleList from "@/components/ArticleList";
import Pagination from "@/components/Pagination";
import { usePageTitle } from "@/lib/hooks";
import type { articlesLoader } from "@/lib/loaders";

export default function ArticlesPage() {
  const { articles, series } = useLoaderData<typeof articlesLoader>();
  usePageTitle("All Articles");

  return (
    <div className="bg-paper">
      <div className="page-container pt-8 md:pt-12 pb-20">
        <p className="text-muted text-xs font-semibold mb-4 font-sans">Archive</p>
        <h1 className="font-serif font-semibold tracking-[-0.02em] text-4xl md:text-5xl leading-tight mb-6">All Articles</h1>

        {articles.data.length > 0 ? (
          <ArticleList articles={articles.data} />
        ) : (
          <p className="text-muted text-base font-sans py-12">No articles here yet.</p>
        )}
        <Pagination meta={articles.meta} />

        {articles.meta.page === 1 && series.map((item) => (
          <section key={item.slug}>
            <div className="border-t-2 border-line my-12" />
            <h2 className="text-muted text-xs font-semibold mb-2 font-sans">
              <Link to={item.path} className="hover:text-accent transition-colors duration-200">{item.title}</Link>
            </h2>
            <ArticleList articles={item.parts} headingLevel="h3" />
          </section>
        ))}
      </div>
    </div>
  );
}
