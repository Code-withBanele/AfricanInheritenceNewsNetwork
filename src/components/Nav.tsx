import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { formatDay } from "@/lib/format";
import { useSite } from "@/lib/hooks";
import DisplayPreferences, { useDisplayPreferences } from "./DisplayPreferences";
import NavigationItem from "./NavigationItem";
import SiteLogo from "./SiteLogo";

type Panel = "menu" | "search" | null;

const iconButton = "w-9 h-9 grid place-items-center text-ink hover:text-accent transition-colors duration-150";
const barLink = (isActive: boolean) =>
  `block whitespace-nowrap py-2.5 text-[13px] font-medium font-sans border-b-2 -mb-px transition-colors duration-150 ${
    isActive ? "border-ink text-ink" : "border-transparent text-ink hover:text-accent"
  }`;

function Icon({ name }: { name: "menu" | "close" | "search" }) {
  const paths = { menu: "M3 6h18M3 12h18M3 18h18", close: "M6 6l12 12M18 6 6 18", search: "m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" };
  return (
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

function SearchForm({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate();
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    if (!query) return;
    void navigate(`/search?q=${encodeURIComponent(query)}`);
    onDone();
  }
  return (
    <form role="search" onSubmit={handleSubmit} className="page-container flex items-center gap-3 py-4">
      <input
        autoFocus
        type="search"
        name="q"
        maxLength={100}
        aria-label="Search the archive"
        placeholder="Search articles, topics, people…"
        className="font-serif min-w-0 flex-1 bg-transparent border-b border-ink py-2 text-xl text-ink placeholder:text-muted outline-none"
      />
      <button type="submit" className="bg-ink text-paper text-sm font-medium font-sans px-5 py-2.5 hover:bg-accent transition-colors duration-150">
        Search
      </button>
    </form>
  );
}

function MobileMenu({ onNavigate, preferences }: { onNavigate: () => void; preferences: ReturnType<typeof useDisplayPreferences> }) {
  const { navigation, categories } = useSite();
  const rowClass = "block py-3 text-base font-sans text-ink hover:text-accent";
  return (
    <div className="page-container max-h-[calc(100dvh-3.5rem)] overflow-y-auto py-4">
      <nav aria-label="Main">
        <ul className="divide-y divide-line">
          {navigation.header.map((link) => (
            <li key={link.url}><NavigationItem link={link} onClick={onNavigate} className={() => `${rowClass} font-semibold`} /></li>
          ))}
        </ul>
        <h2 className="text-muted text-xs font-sans mt-6 mb-1">Sections</h2>
        <ul className="grid grid-cols-2 gap-x-6">
          {categories.map((category) => (
            <li key={category.slug} className="border-t border-line">
              <Link to={`/categories/${category.slug}`} onClick={onNavigate} className={rowClass}>{category.name}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-line mt-4 pt-4"><DisplayPreferences {...preferences} /></div>
    </div>
  );
}

export default function Nav() {
  const { name, navigation, categories } = useSite();
  const { pathname } = useLocation();
  const preferences = useDisplayPreferences();
  const [panel, setPanel] = useState<Panel>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const isHome = pathname === "/";
  const close = () => setPanel(null);
  const toggle = (next: Panel) => setPanel((current) => (current === next ? null : next));

  useEffect(() => {
    if (!panel) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setPanel(null);
      opener.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [panel]);

  const searchButton = (
    <button
      type="button"
      aria-label={panel === "search" ? "Close search" : "Search"}
      aria-expanded={panel === "search"}
      onClick={(event) => {
        opener.current = event.currentTarget;
        toggle("search");
      }}
      className={iconButton}
    >
      <Icon name={panel === "search" ? "close" : "search"} />
    </button>
  );

  return (
    <>
      {/* Desktop masthead. Scrolls away, leaving the section bar. */}
      <div className="hidden lg:block">
        <div className="page-container grid grid-cols-[1fr_auto_1fr] items-center gap-8 py-5">
          <div className="flex items-center gap-4">
            <Link to="/" tabIndex={-1} aria-hidden="true"><SiteLogo className={isHome ? "h-14 w-auto max-w-none" : "h-11 w-auto max-w-none"} /></Link>
            <p className="text-xs font-sans font-semibold text-ink leading-snug text-balance">{formatDay()}</p>
          </div>
          <Link
            to="/"
            className={`font-serif font-semibold tracking-[-0.025em] text-ink leading-none text-center ${isHome ? "text-[2.4rem] xl:text-[3.1rem]" : "text-3xl"}`}
          >
            {name}
          </Link>
          <div className="justify-self-end"><DisplayPreferences {...preferences} /></div>
        </div>
      </div>

      <header className="sticky top-0 z-50 bg-paper border-b border-line lg:border-t lg:border-b-ink">
        {/* Mobile bar */}
        <div className="lg:hidden flex items-center justify-between h-14 px-3">
          <button
            type="button"
            aria-label={panel === "menu" ? "Close menu" : "Open menu"}
            aria-expanded={panel === "menu"}
            onClick={(event) => {
              opener.current = event.currentTarget;
              toggle("menu");
            }}
            className={iconButton}
          >
            <Icon name={panel === "menu" ? "close" : "menu"} />
          </button>
          <Link to="/" onClick={close} className="font-serif font-semibold tracking-[-0.02em] text-ink text-center leading-none text-[1.05rem] sm:text-2xl">
            {name}
          </Link>
          {searchButton}
        </div>

        {/* Desktop section bar */}
        <div className="hidden lg:block page-container">
          <div className="flex items-center justify-between gap-6">
            <nav aria-label="Main" className="min-w-0 overflow-x-auto">
              <ul className="flex items-center gap-6">
                {navigation.header.map((link) => (
                  <li key={link.url}><NavigationItem link={link} className={barLink} /></li>
                ))}
                <li aria-hidden="true" className="h-4 border-l border-line" />
                {categories.map((category) => (
                  <li key={category.slug}>
                    <NavLink to={`/categories/${category.slug}`} className={({ isActive }) => barLink(isActive)}>{category.name}</NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            {searchButton}
          </div>
        </div>

        {panel && (
          <div className="absolute inset-x-0 top-full bg-paper border-y border-line shadow-[0_12px_24px_-12px_rgba(0,0,0,0.25)]">
            {panel === "search" ? <SearchForm onDone={close} /> : <div className="lg:hidden"><MobileMenu onNavigate={close} preferences={preferences} /></div>}
          </div>
        )}
      </header>

      {isHome && (
        <p className="lg:hidden page-container py-3 text-xs font-sans font-semibold text-ink border-b border-line">{formatDay()}</p>
      )}
    </>
  );
}
