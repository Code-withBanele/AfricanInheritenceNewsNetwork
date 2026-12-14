import { Link } from "react-router";
import { formatDate } from "@/lib/format";
import type { ArticleSummary } from "@/types/api";
import CmsImage from "./CmsImage";

interface ArticleListProps {
  articles: ArticleSummary[];
  /** Hidden on pages that are already about one category. */
  showCategory?: boolean;
  headingLevel?: "h2" | "h3";
}

/** Stories in date order: date, headline, picture. */
export default function ArticleList({ articles, showCategory = true, headingLevel: Heading = "h2" }: ArticleListProps) {
  return (
    <div className="divide-y divide-line">
      {articles.map((article) => {
        const comingSoon = article.status === "coming_soon";
        const details = [article.author?.name, article.readingMinutes && `${article.readingMinutes} min read`].filter(Boolean).join(" — ");
        return (
          <Link
            key={article.slug}
            to={article.path}
            className="group grid grid-cols-[1fr_6rem] md:grid-cols-[9rem_1fr_13rem] gap-x-5 md:gap-x-8 gap-y-2 py-6"
          >
            <p className="col-span-2 md:col-span-1 text-faint text-xs font-sans md:pt-1.5">
              {comingSoon ? "Coming soon" : formatDate(article.publishedAt)}
            </p>
            <div className={article.image ? "" : "col-span-2"}>
              {showCategory && article.category && (
                <p className="text-accent text-xs font-semibold font-sans mb-1.5">{article.category.name}</p>
              )}
              <Heading className="font-serif font-semibold tracking-[-0.01em] text-ink text-xl md:text-2xl leading-[1.18] text-pretty transition-colors duration-150 group-hover:text-muted">
                {article.title}
              </Heading>
              <p className="hidden sm:[display:-webkit-box] font-serif text-muted text-base leading-snug mt-2 max-w-2xl line-clamp-2">
                {article.excerpt || article.subtitle}
              </p>
              {!comingSoon && <p className="text-faint text-xs font-sans mt-2.5">{details}</p>}
            </div>
            {article.image && (
              <div className="overflow-hidden bg-placeholder aspect-square md:aspect-[3/2] self-start">
                <CmsImage image={article.image} sizes="(min-width: 768px) 208px, 96px" className="w-full h-full object-cover" />
              </div>
            )}
          </Link>
        );
      })}
    </div>
  );
}
