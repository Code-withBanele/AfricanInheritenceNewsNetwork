import { Link, useLocation } from "react-router";
import type { Paginated } from "@/types/api";

export default function Pagination({ meta }: { meta: Paginated<unknown>["meta"] }) {
  const { pathname, search } = useLocation();
  const pages = Math.ceil(meta.total / meta.limit);
  if (pages <= 1) return null;

  const addressOf = (page: number) => {
    const params = new URLSearchParams(search);
    if (page > 1) params.set("page", String(page));
    else params.delete("page");
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
  const linkClass = "text-sm text-accent hover:underline font-sans";

  return (
    <nav aria-label="Pages" className="flex items-center justify-between border-t border-line pt-8 mt-4">
      {meta.page > 1 ? <Link to={addressOf(meta.page - 1)} className={linkClass}>← Newer</Link> : <span />}
      <span className="text-faint text-xs font-sans">Page {meta.page} of {pages}</span>
      {meta.page < pages ? <Link to={addressOf(meta.page + 1)} className={linkClass}>Older →</Link> : <span />}
    </nav>
  );
}
