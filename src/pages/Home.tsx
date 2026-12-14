import type { ReactNode } from "react";
import { Link, useLoaderData } from "react-router";
import CmsImage from "@/components/CmsImage";
import StoryCard from "@/components/StoryCard";
import { byline } from "@/lib/format";
import { usePageTitle, useSite } from "@/lib/hooks";
import type { ArticleSummary, Homepage, Image } from "@/types/api";

type Hero = NonNullable<Homepage["hero"]>;
type Rail = NonNullable<Homepage["recent"]>;

function SectionHeading({ children }: { children: ReactNode }) {
  return <h2 className="text-ink text-[13px] font-bold font-sans mb-4">{children}</h2>;
}

interface LeadDetails {
  to: string;
  label: string;
  title: string;
  summary: string;
  image: Image | null;
  details: string;
}

function describeLead(hero: Hero): LeadDetails {
  if (hero.type === "series") {
    const { series, label } = hero;
    return { to: series.path, label: label || "Series", title: series.title, summary: series.description, image: series.image, details: `${series.parts.length} parts` };
  }
  const { article, label } = hero;
  return {
    to: article.path,
    label: label || article.category?.name || "",
    title: article.title,
    summary: article.excerpt || article.subtitle,
    image: article.image,
    details: byline(article),
  };
}

function Lead({ hero }: { hero: Hero }) {
  const { to, label, title, summary, image, details } = describeLead(hero);
  return (
    <Link to={to} className="group grid md:grid-cols-[5fr_7fr] gap-x-8 gap-y-5">
      {image && (
        <div className="md:order-2 overflow-hidden bg-placeholder aspect-[3/2] self-start">
          <CmsImage image={image} sizes="(min-width: 1024px) 40vw, 100vw" priority className="w-full h-full object-cover" />
        </div>
      )}
      <div className={image ? "" : "md:col-span-2"}>
        {label && <p className="text-accent text-xs font-semibold font-sans mb-2">{label}</p>}
        <h1 className="font-serif font-semibold text-ink text-[2.1rem] md:text-4xl xl:text-[2.75rem] leading-[1.04] tracking-[-0.022em] text-balance transition-colors duration-150 group-hover:text-muted">
          {title}
        </h1>
        {summary && <p className="font-serif text-soft text-lg leading-[1.4] mt-4 line-clamp-6">{summary}</p>}
        <p className="text-faint text-xs font-sans mt-4">{details}</p>
      </div>
    </Link>
  );
}

function FeaturedRow({ heading, articles }: { heading: string; articles: ArticleSummary[] }) {
  return (
    <section className="border-t border-line mt-8 pt-5">
      <SectionHeading>{heading}</SectionHeading>
      <div className="grid sm:grid-cols-2 gap-x-16 gap-y-8">
        {articles.map((article, index) => (
          <div key={article.slug} className={index % 2 ? "relative sm:before:absolute sm:before:inset-y-0 sm:before:-left-8 sm:before:border-l sm:before:border-line" : ""}>
            <StoryCard article={article} picture="top" showCategory sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" />
          </div>
        ))}
      </div>
    </section>
  );
}

function RecentRail({ heading, articles }: Rail) {
  return (
    <section>
      <SectionHeading>{heading}</SectionHeading>
      <ul className="divide-y divide-line">
        {articles.map((article, index) => (
          <li key={article.slug} className="py-4 first:pt-0 last:pb-0">
            <StoryCard article={article} size="small" picture={index < 2 ? "side" : "none"} showExcerpt={index >= 2} showCategory />
          </li>
        ))}
      </ul>
    </section>
  );
}

function SeriesBand({ heading, series }: NonNullable<Homepage["series"]>) {
  return (
    <section className="border-t-2 border-ink mt-12 pt-5">
      <SectionHeading>{heading}</SectionHeading>
      <div className="grid lg:grid-cols-12 gap-8">
        <Link to={series.path} className="group lg:col-span-8 grid sm:grid-cols-2 gap-6">
          {series.image && (
            <div className="overflow-hidden bg-placeholder aspect-[3/2] self-start">
              <CmsImage image={series.image} sizes="(min-width: 1024px) 33vw, 100vw" className="w-full h-full object-cover" />
            </div>
          )}
          <div>
            <h3 className="font-serif font-semibold text-ink text-3xl leading-[1.08] tracking-[-0.015em] text-balance transition-colors duration-150 group-hover:text-muted">
              {series.title}
            </h3>
            <p className="font-serif text-muted text-base leading-snug mt-3 line-clamp-5">{series.description}</p>
          </div>
        </Link>
        <ol className="lg:col-span-4 lg:border-l lg:border-line lg:pl-8 divide-y divide-line self-start">
          {series.parts.map((part, index) => (
            <li key={part.slug}>
              <Link to={`${series.path}/${part.slug}`} className="group flex items-baseline gap-4 py-3.5">
                <span aria-hidden="true" className="font-serif text-accent text-lg leading-none">{index + 1}</span>
                <span>
                  <span className="font-serif font-semibold text-ink text-[1.0625rem] leading-snug block transition-colors duration-150 group-hover:text-muted">{part.title}</span>
                  <span className="text-faint text-xs font-sans">
                    {part.status === "coming_soon" ? "Coming soon" : byline(part, { author: false })}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function CategoryColumns({ heading, groups }: NonNullable<Homepage["sections"]>) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10 mt-12">
      {groups.map(({ category, articles }) => (
        <section key={category.slug} className="border-t-2 border-ink pt-4">
          <h2 className="text-[13px] font-bold font-sans mb-4">
            <Link to={`/categories/${category.slug}`} className="text-ink hover:text-accent transition-colors duration-150">
              <span className="sr-only">{heading} </span>
              {category.name} <span aria-hidden="true">&rsaquo;</span>
            </Link>
          </h2>
          <ul className="divide-y divide-line">
            {articles.map((article, index) => (
              <li key={article.slug} className="py-4 first:pt-0 last:pb-0">
                <StoryCard article={article} size="small" picture={index === 0 ? "top" : "none"} showExcerpt={false} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function Home() {
  const { hero, featured, recent, series, sections } = useLoaderData<Homepage>();
  const { name } = useSite();
  usePageTitle();
  const hasMain = hero || featured;

  return (
    <div className="page-container py-6 lg:py-8">
      {!hero && <h1 className="sr-only">{name}</h1>}
      <div className="grid lg:grid-cols-12 gap-y-10">
        {hasMain && (
          <div className={recent ? "lg:col-span-9 lg:pr-8 lg:border-r lg:border-line" : "lg:col-span-12"}>
            {hero && <Lead hero={hero} />}
            {featured && <FeaturedRow {...featured} />}
          </div>
        )}
        {recent && (
          <aside className={hasMain ? "lg:col-span-3 lg:pl-8 border-t border-line pt-5 lg:border-t-0 lg:pt-0" : "lg:col-span-12"}>
            <RecentRail {...recent} />
          </aside>
        )}
      </div>
      {series && <SeriesBand {...series} />}
      {sections && <CategoryColumns {...sections} />}
    </div>
  );
}
