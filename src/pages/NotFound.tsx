import { Link } from "react-router";
import { usePageTitle } from "@/lib/hooks";

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <div className="page-container py-24 text-center">
      <h1 className="font-serif text-8xl mb-6 text-line">404</h1>
      <p className="text-muted text-xl mb-8 font-sans">This page could not be found.</p>
      <Link to="/" className="text-sm text-accent border border-accent px-6 py-3 hover:bg-accent hover:text-on-inverse transition-all duration-200 font-sans">
        Return Home
      </Link>
    </div>
  );
}
