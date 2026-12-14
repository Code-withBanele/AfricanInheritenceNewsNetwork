import { Link } from "react-router";
import { byline } from "@/lib/format";
import type { ArticleSummary } from "@/types/api";
import CmsImage from "./CmsImage";

const HEADLINE = {
  large: "text-2xl md:text-[1.75rem] leading-[1.12]",
  medium: "text-xl leading-[1.18]",
  small: "text-[1.0625rem] leading-[1.25]",
};

interface StoryCardProps {
  article: ArticleSummary;
  size?: keyof typeof HEADLINE;
  /** Above the headline, beside it, or not at all. */
  picture?: "top" | "side" | "none";
  showExcerpt?: boolean;
  showCategory?: boolean;
  sizes?: string;
}

/** One story in a news grid. The whole card is a link. */
export default function StoryCard({
  article,
  size = "medium",
  picture = "none",
  showExcerpt = true,
  showCategory = false,
  sizes = "(min-width: 1024px) 33vw, 100vw",
}: StoryCardProps) {
  const image = picture !== "none" && article.image && (
    <div className={`overflow-hidden bg-placeholder ${picture === "top" ? "aspect-[3/2] mb-3" : "aspect-square w-24 shrink-0 lg:hidden xl:block xl:w-20"}`}>
      <CmsImage image={article.image} sizes={picture === "top" ? sizes : "96px"} className="w-full h-full object-cover" />
    </div>
  );
  return (
    <Link to={article.path} className={`group ${picture === "side" ? "flex items-start justify-between gap-4" : "block"}`}>
      {picture === "top" && image}
      <div className="min-w-0">
        {showCategory && article.category && (
          <p className="text-accent text-xs font-semibold font-sans mb-1.5">{article.category.name}</p>
        )}
        <h3 className={`font-serif font-semibold tracking-[-0.01em] text-ink text-pretty transition-colors duration-150 group-hover:text-muted ${HEADLINE[size]}`}>
          {article.title}
        </h3>
        {showExcerpt && article.excerpt && (
          <p className={`font-serif text-muted text-[0.95rem] leading-snug mt-2 line-clamp-3 ${size === "small" ? "lg:hidden xl:[display:-webkit-box]" : ""}`}>{article.excerpt}</p>
        )}
        <p className="text-faint text-xs font-sans mt-2">{byline(article, { author: false })}</p>
      </div>
      {picture === "side" && image}
    </Link>
  );
}
