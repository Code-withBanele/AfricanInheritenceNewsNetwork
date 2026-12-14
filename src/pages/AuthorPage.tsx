import { useLoaderData } from "react-router";
import ArticleList from "@/components/ArticleList";
import Breadcrumbs from "@/components/Breadcrumbs";
import CmsImage from "@/components/CmsImage";
import { usePageTitle } from "@/lib/hooks";
import type { AuthorProfile } from "@/types/api";

export default function AuthorPage() {
  const author = useLoaderData<AuthorProfile>();
  usePageTitle(author.name);

  return (
    <div className="bg-paper">
      <div className="page-container pt-8 md:pt-12 pb-20">
        <Breadcrumbs trail={[{ to: "/", label: "Home" }, { to: "/articles", label: "Articles" }]} current={author.name} />
        <header className="max-w-3xl mt-10 mb-14">
          {author.photo && (
            <CmsImage image={author.photo} sizes="112px" className="w-28 h-28 object-cover mb-8" />
          )}
          {author.role && <p className="text-accent text-xs font-semibold mb-2 font-sans">{author.role}</p>}
          <h1 className="font-serif font-semibold tracking-[-0.02em] text-4xl md:text-5xl leading-tight mb-6">{author.name}</h1>
          <div className="flex flex-col gap-4 text-soft text-lg leading-relaxed font-sans">
            {author.bio.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
        </header>
        {author.articles.length > 0 && (
          <>
            <h2 className="text-muted text-xs font-semibold font-sans border-b border-line pb-5">Articles</h2>
            <ArticleList articles={author.articles} headingLevel="h3" />
          </>
        )}
      </div>
    </div>
  );
}
