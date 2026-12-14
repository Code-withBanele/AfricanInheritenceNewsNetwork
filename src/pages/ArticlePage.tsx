import { Link, useLoaderData } from "react-router";
import ArticleContent from "@/components/ArticleContent";
import Breadcrumbs from "@/components/Breadcrumbs";
import CmsImage from "@/components/CmsImage";
import ShareButton from "@/components/ShareButton";
import { byline } from "@/lib/format";
import { usePageTitle } from "@/lib/hooks";
import type { Article, ArticleSummary, SeriesReference } from "@/types/api";

function ArticleHeader({ article }: { article: Article }) {
  const { series, category, author } = article;
  return (
    <header className="page-container pt-8 md:pt-12 pb-8">
      <div className="max-w-[46rem] mx-auto">
        <Breadcrumbs
          trail={[
            { to: "/", label: "Home" },
            { to: "/articles", label: "Articles" },
            ...(series ? [{ to: series.path, label: series.title }] : []),
          ]}
        />
        {series && (
          <Link
            to={series.path}
            className="inline-block mb-5 text-accent text-xs font-semibold font-sans hover:underline underline-offset-4"
          >
            {series.position ? `Part ${series.position} of ${article.seriesParts.length} — ` : ""}
            {series.title}
          </Link>
        )}
        {category && (
          <p className="text-accent text-xs font-semibold mb-3 font-sans">
            <Link to={`/categories/${category.slug}`} className="hover:underline underline-offset-4">{category.name}</Link>
          </p>
        )}
        <h1 className="font-serif font-semibold tracking-[-0.022em] text-[2.3rem] md:text-5xl leading-[1.05] mb-5 text-balance">{article.title}</h1>
        <p className="font-serif text-soft text-xl md:text-[1.4rem] leading-[1.4] mb-7">
          {article.subtitle || article.excerpt}
        </p>
        <div className="flex items-center justify-between gap-6 border-t border-b border-line py-4">
          <div>
            {author && (
              <Link to={`/authors/${author.slug}`} className="text-sm font-medium font-sans text-ink hover:text-accent transition-colors duration-200">
                {author.name}
              </Link>
            )}
            <p className="text-xs text-faint font-sans">{byline(article, { author: false })}</p>
          </div>
          <ShareButton title={article.title} text={article.excerpt} />
        </div>
      </div>
    </header>
  );
}

function SeriesParts({ series, parts, current }: { series: SeriesReference; parts: ArticleSummary[]; current: string }) {
  return (
    <section className="bg-surface py-12 md:py-16">
      <div className="page-container">
        <h2 className="text-muted text-xs font-semibold mb-8 font-sans">Continue the Series</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {parts.map((part, index) => {
            const isCurrent = part.slug === current;
            return (
              <Link
                key={part.slug}
                to={`${series.path}/${part.slug}`}
                aria-current={isCurrent ? "page" : undefined}
                className={`group p-6 border bg-raised transition-colors duration-200 ${isCurrent ? "border-accent" : "border-line hover:border-accent"}`}
              >
                <p className="text-accent text-xs font-semibold mb-3 font-sans">Part {index + 1}</p>
                <h3 className={`font-serif text-lg leading-snug mb-2 transition-colors duration-200 ${isCurrent ? "text-accent" : "group-hover:text-accent"}`}>
                  {part.title}
                </h3>
                <p className="text-faint text-xs font-sans">
                  {part.status === "coming_soon" ? "Coming Soon" : "Released · Read Now"}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Related({ articles }: { articles: ArticleSummary[] }) {
  return (
    <section className="page-container py-16 md:py-20">
      <h2 className="text-muted text-xs font-semibold mb-10 font-sans">Related Reading</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {articles.map((article) => (
          <Link key={article.slug} to={article.path} className="group">
            {article.image && (
              <div className="overflow-hidden bg-placeholder mb-4 aspect-video">
                <CmsImage
                  image={article.image}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
            )}
            {article.category && (
              <p className="text-accent text-xs font-semibold mb-1 font-sans">{article.category.name}</p>
            )}
            <h3 className="font-serif text-xl leading-snug transition-colors duration-200 group-hover:text-accent">{article.title}</h3>
          </Link>
        ))}
      </div>
    </section>
  );
}

function ComingSoon({ article }: { article: Article }) {
  const { series } = article;
  return (
    <div className="bg-paper min-h-[70vh] flex items-center">
      <div className="max-w-2xl mx-auto w-full px-5 py-20 md:py-28 text-center">
        <p className="text-accent text-xs font-semibold mb-5 font-sans">
          {series ? `${series.title}${series.position ? ` · Part ${series.position}` : ""}` : article.title}
        </p>
        <h1 className="font-serif text-5xl md:text-7xl leading-tight mb-6">Coming Soon</h1>
        <p className="text-muted text-lg md:text-xl leading-relaxed mb-10 font-sans">
          {article.excerpt || "This story has not yet been released."}
        </p>
        <Link
          to={series?.path ?? "/articles"}
          className="inline-flex text-sm text-ink border border-ink px-5 py-3 hover:bg-accent hover:border-accent hover:text-on-inverse transition-colors duration-200 font-sans"
        >
          {series ? "Return to the Series" : "All Articles"}
        </Link>
      </div>
    </div>
  );
}

export default function ArticlePage({ preview = false }: { preview?: boolean }) {
  const article = useLoaderData<Article>();
  usePageTitle(article.seo.title);

  if (article.status === "coming_soon" && !preview) return <ComingSoon article={article} />;

  return (
    <article className="bg-paper">
      {preview && (
        <p role="status" className="bg-accent text-on-inverse text-center text-sm px-6 py-2 font-sans">
          Preview. Readers see only what has been published.
        </p>
      )}
      <ArticleHeader article={article} />

      {article.image && (
        <figure className="max-w-[1040px] mx-auto md:px-8 mb-10">
          <div className="overflow-hidden bg-placeholder aspect-[3/2] md:aspect-video">
            <CmsImage image={article.image} sizes="(min-width: 1040px) 976px, 100vw" priority className="w-full h-full object-cover" />
          </div>
        </figure>
      )}

      <div className="page-container pb-16">
        <div className="max-w-[38rem] mx-auto">
          {article.subtitle && article.excerpt && (
            <p className="font-serif text-ink text-xl md:text-2xl leading-relaxed mb-10 border-l-[3px] border-accent pl-6">
              {article.excerpt}
            </p>
          )}
          <ArticleContent blocks={article.blocks} />
        </div>
      </div>

      {article.series && article.seriesParts.length > 1 && (
        <SeriesParts series={article.series} parts={article.seriesParts} current={article.slug} />
      )}
      {article.related.length > 0 && <Related articles={article.related} />}
    </article>
  );
}
