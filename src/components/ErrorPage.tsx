import { useRouteError } from "react-router";
import { ApiError } from "@/lib/api";
import { usePageTitle } from "@/lib/hooks";
import NotFound from "@/pages/NotFound";

/** Shown when a page's content could not be loaded. */
export default function ErrorPage() {
  const error = useRouteError();
  if (error instanceof ApiError && error.status === 404) return <NotFound />;
  return <Unavailable message={error instanceof ApiError ? error.message : "Something went wrong on this page."} />;
}

function Unavailable({ message }: { message: string }) {
  usePageTitle("Temporarily unavailable");
  return (
    <div role="alert" className="page-container py-24 md:py-32 text-center">
      <h1 className="font-serif text-4xl md:text-5xl mb-5">We'll be right back.</h1>
      <p className="text-muted text-lg mb-8 font-sans">{message}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="text-sm text-accent border border-accent px-6 py-3 hover:bg-accent hover:text-on-inverse transition-all duration-200 font-sans"
      >
        Try again
      </button>
    </div>
  );
}
