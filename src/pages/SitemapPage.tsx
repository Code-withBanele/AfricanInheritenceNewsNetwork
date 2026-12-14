import type { ReactNode } from "react";
import { Link, useLoaderData } from "react-router";
import { usePageTitle, useSite } from "@/lib/hooks";
import type { sitemapLoader } from "@/lib/loaders";

const mainPages = [
  { to: "/", label: "Home", description: "Featured stories and the latest editorial work." },
  { to: "/articles", label: "All Articles", description: "The complete archive." },
  { to: "/categories", label: "Categories", description: "Browse the archive by subject." },
  { to: "/search", label: "Search", description: "Search the archive." },
  { to: "/feedback", label: "Feedback", description: "Share a correction, suggestion, or response." },
];

export default function SitemapPage() {
  const { articles, total, series, pages } = useLoaderData<typeof sitemapLoader>();
  const { categories } = useSite();
  usePageTitle("Sitemap");

  return (
    <div className="bg-paper">
      <div className="page-container pt-8 md:pt-12 pb-20">
        <header className="max-w-3xl mb-16 md:mb-20">
          <p className="text-accent text-xs font-semibold mb-4 font-sans">Directory</p>
          <h1 className="font-serif font-semibold tracking-[-0.02em] text-4xl md:text-5xl leading-tight mb-5">Sitemap</h1>
          <p className="text-muted text-base leading-relaxed font-sans">
            A complete guide to the pages, series, categories, and articles published by AHNN.
          </p>
        </header>

        <div className="grid lg:grid-cols-2 gap-x-20 gap-y-16 max-w-6xl">
          <Section title="Pages">
            {mainPages.map((page) => <Entry key={page.to} {...page} />)}
            {pages.map((page) => <Entry key={page.slug} to={`/${page.slug}`} label={page.title} />)}
          </Section>
          <Section title="Categories">
            {categories.map((category) => (
              <Entry key={category.slug} to={`/categories/${category.slug}`} label={category.name} description="View articles in this category." />
            ))}
          </Section>
          {series.map((item) => (
            <Section key={item.slug} title={item.title}>
              {item.parts.map((part) => (
                <Entry
                  key={part.slug}
                  to={`${item.path}/${part.slug}`}
                  label={part.title}
                  description={part.status === "coming_soon" ? "Coming Soon" : part.subtitle}
                />
              ))}
            </Section>
          ))}
          <Section title="Archive">
            {articles.map((article) => (
              <Entry key={article.slug} to={article.path} label={article.title} description={article.category?.name} />
            ))}
            {total > articles.length && <Entry to="/articles" label="Older articles" description="Continue in the archive." />}
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-muted text-xs font-semibold mb-5 font-sans">{title}</h2>
      <ul className="border-t border-line">{children}</ul>
    </section>
  );
}

function Entry({ to, label, description }: { to: string; label: string; description?: string }) {
  return (
    <li className="border-b border-line">
      <Link to={to} className="group flex items-start justify-between gap-5 py-5">
        <span>
          <span className="font-serif block text-ink text-xl leading-snug transition-colors duration-200 group-hover:text-accent">{label}</span>
          {description && <span className="block text-muted text-sm leading-relaxed mt-1 font-sans">{description}</span>}
        </span>
        <span aria-hidden="true" className="mt-1 text-accent transition-transform duration-200 group-hover:translate-x-1">&#8599;</span>
      </Link>
    </li>
  );
}
