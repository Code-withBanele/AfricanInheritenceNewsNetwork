import { Link, useLoaderData } from "react-router";
import CmsImage from "@/components/CmsImage";
import { byline } from "@/lib/format";
import { usePageTitle } from "@/lib/hooks";
import type { Series } from "@/types/api";

const CONTAINER = "page-container";

export default function SeriesPage() {
  const series = useLoaderData<Series>();
  usePageTitle(series.title);

  return (
    <div className="bg-paper">
      <section className="relative h-[48vh] md:h-[60vh] overflow-hidden bg-inverse">
        {series.image && (
          <CmsImage image={series.image} sizes="100vw" priority className="absolute inset-0 w-full h-full object-cover opacity-50" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/80" />
        <div className={`absolute bottom-0 left-0 right-0 ${CONTAINER} pb-12 md:pb-16`}>
          <span className="inline-block text-on-inverse text-xs font-semibold mb-3 font-sans">
            Editorial Series
          </span>
          <h1 className="font-serif font-semibold tracking-[-0.022em] text-on-inverse text-4xl md:text-6xl leading-[1.05] max-w-4xl text-balance">
            {series.title}
          </h1>
        </div>
      </section>

      {series.description && (
        <section className={`${CONTAINER} py-14 md:py-20`}>
          <div className="grid lg:grid-cols-[200px_1fr] gap-8 lg:gap-16">
            <h2 className="text-muted text-xs font-semibold font-sans">About this series</h2>
            <p className="font-serif text-ink text-xl md:text-2xl leading-relaxed max-w-3xl">{series.description}</p>
          </div>
        </section>
      )}

      <section className={CONTAINER}>
        <div className="border-t border-line pt-14 md:pt-20 pb-14 md:pb-20">
          <h2 className="text-muted text-xs font-semibold mb-2 font-sans">
            {series.parts.length} Part{series.parts.length !== 1 ? "s" : ""}
          </h2>
          <ol className="divide-y divide-line">
            {series.parts.map((part, index) => {
              const comingSoon = part.status === "coming_soon";
              return (
                <li key={part.slug}>
                  <Link
                    to={`${series.path}/${part.slug}`}
                    className="group grid md:grid-cols-[80px_1fr_320px] gap-6 md:gap-10 items-center py-10 md:py-14"
                  >
                    <span aria-hidden="true" className="font-serif text-[4rem] md:text-[5rem] leading-none text-line transition-colors duration-300 group-hover:text-accent/30 select-none">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="text-accent text-xs font-semibold mb-3 font-sans">
                        {comingSoon ? `Part ${index + 1}` : "Released"}
                      </p>
                      <h3 className="font-serif text-ink text-2xl md:text-3xl leading-tight mb-3 transition-colors duration-200 group-hover:text-accent">
                        {part.title}
                      </h3>
                      <p className="text-soft text-base leading-relaxed mb-4 font-sans max-w-xl">
                        {comingSoon ? "Coming Soon" : part.subtitle || part.excerpt}
                      </p>
                      {!comingSoon && <p className="text-faint text-xs font-sans">{byline(part)}</p>}
                    </div>
                    {part.image && (
                      <div className="hidden md:block overflow-hidden bg-placeholder aspect-[16/10]">
                        <CmsImage
                          image={part.image}
                          sizes="320px"
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                      </div>
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </div>
  );
}
