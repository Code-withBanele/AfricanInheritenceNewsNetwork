import { useLoaderData } from "react-router";
import ArticleContent from "@/components/ArticleContent";
import CmsImage from "@/components/CmsImage";
import { usePageTitle } from "@/lib/hooks";
import type { Page, TeamMember } from "@/types/api";

const CONTAINER = "page-container";

function Team({ intro, members }: { intro: string; members: TeamMember[] }) {
  return (
    <section className="bg-inverse text-on-inverse">
      <div className={`${CONTAINER} py-16 md:py-24`}>
        <div className="grid lg:grid-cols-[200px_minmax(0,1fr)] gap-10 lg:gap-20 mb-14 md:mb-20">
          <h2 className="text-accent text-xs font-semibold font-sans">Founders</h2>
          {intro && <p className="font-serif max-w-2xl text-3xl md:text-4xl leading-[1.18]">{intro}</p>}
        </div>
        <div className="lg:ml-[280px] border-t border-inverse-line">
          {members.map((member) => (
            <article key={member.slug} className="grid md:grid-cols-[96px_minmax(0,1fr)] gap-7 md:gap-10 py-10 md:py-14 border-b border-inverse-line">
              {member.photo ? (
                <CmsImage image={member.photo} sizes="96px" className="w-24 h-24 object-cover" />
              ) : (
                <div aria-hidden="true" className="font-serif w-14 h-14 rounded-full border border-accent text-accent flex items-center justify-center text-2xl">
                  {member.name.charAt(0)}
                </div>
              )}
              <div className="max-w-3xl">
                {member.role && <p className="text-accent text-xs font-semibold mb-3 font-sans">{member.role}</p>}
                <h3 className="font-serif text-3xl md:text-4xl leading-tight mb-6">{member.name}</h3>
                <div className="space-y-5 text-on-inverse-soft text-base md:text-lg leading-[1.75] font-sans">
                  {member.bio.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturePage({ page }: { page: Page }) {
  return (
    <>
      <header className="border-b border-line">
        <div className={`${CONTAINER} pt-10 md:pt-16 pb-10 md:pb-16`}>
          {page.eyebrow && <p className="text-accent text-xs font-semibold mb-6 font-sans">{page.eyebrow}</p>}
          <div className="grid lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,.65fr)] gap-12 lg:gap-20 items-end">
            <h1 className="font-serif text-ink font-semibold text-5xl md:text-6xl leading-none tracking-[-0.03em] text-balance">{page.title}</h1>
            {page.tagline && <p className="text-soft text-lg leading-relaxed pb-1 font-sans">{page.tagline}</p>}
          </div>
        </div>
      </header>
      <section className={`${CONTAINER} py-16 md:py-24`}>
        <div className="max-w-3xl lg:ml-[280px]">
          {page.lead && <p className="font-serif text-ink text-2xl md:text-[2rem] leading-[1.38] mb-12">{page.lead}</p>}
          <ArticleContent blocks={page.blocks} />
        </div>
      </section>
    </>
  );
}

function StandardPage({ page }: { page: Page }) {
  return (
    <div className={`${CONTAINER} pt-8 md:pt-12 pb-20`}>
      <div className="max-w-2xl">
        {page.eyebrow && <p className="text-accent text-xs font-semibold mb-4 font-sans">{page.eyebrow}</p>}
        <h1 className="font-serif font-semibold tracking-[-0.02em] text-4xl md:text-5xl leading-tight mb-4">{page.title}</h1>
        {page.tagline && <p className="text-faint text-sm mb-14 font-sans">{page.tagline}</p>}
        {page.lead && <p className="font-serif text-ink text-2xl leading-relaxed mb-10">{page.lead}</p>}
        <ArticleContent blocks={page.blocks} />
      </div>
    </div>
  );
}

/** About, Privacy and any other page created in the CMS. */
export default function CmsPage() {
  const page = useLoaderData<Page>();
  usePageTitle(page.seo.title);
  return (
    <div className="bg-paper">
      {page.layout === "feature" ? <FeaturePage page={page} /> : <StandardPage page={page} />}
      {page.team.length > 0 && <Team intro={page.teamIntro} members={page.team} />}
    </div>
  );
}
