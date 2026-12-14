import { Link } from "react-router";
import { useSite } from "@/lib/hooks";
import NavigationItem from "./NavigationItem";

const linkClass = () => "text-sm font-sans text-ink hover:text-accent transition-colors duration-150";
const smallLinkClass = () => "text-xs font-sans text-muted hover:text-ink transition-colors duration-150";
const headingClass = "text-ink text-[13px] font-bold font-sans mb-4";

export default function Footer() {
  const { name, description, navigation, categories, socialLinks } = useSite();

  return (
    <footer className="page-container mt-16 pb-10">
      <div className="border-t-2 border-ink pt-px"><div className="border-t border-ink" /></div>
      <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-12 pt-8 pb-12">
        <div className="sm:col-span-2 lg:col-span-5">
          <Link to="/" className="font-serif font-semibold tracking-[-0.02em] text-ink text-2xl leading-none">{name}</Link>
          <p className="font-serif text-muted text-base leading-snug max-w-md mt-4">{description}</p>
          {socialLinks.length > 0 && (
            <ul className="flex flex-wrap gap-x-6 gap-y-2 mt-5">
              {socialLinks.map(({ label, url }) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className={linkClass()}>{label}</a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav aria-labelledby="footer-sections" className="lg:col-span-4">
          <h2 id="footer-sections" className={headingClass}>Sections</h2>
          <ul className="grid grid-cols-2 gap-x-8 gap-y-2.5">
            {categories.map((category) => (
              <li key={category.slug}><Link to={`/categories/${category.slug}`} className={linkClass()}>{category.name}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-navigation" className="lg:col-span-3">
          <h2 id="footer-navigation" className={headingClass}>Explore</h2>
          <ul className="flex flex-col gap-2.5">
            {navigation.footer.map((link) => (
              <li key={link.url}><NavigationItem link={link} className={linkClass} /></li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line pt-5 flex flex-col sm:flex-row justify-between gap-4">
        <p className="text-muted text-xs font-sans">&copy; {new Date().getFullYear()} {name}</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {navigation.legal.map((link) => (
            <li key={link.url}><NavigationItem link={link} className={smallLinkClass} /></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
