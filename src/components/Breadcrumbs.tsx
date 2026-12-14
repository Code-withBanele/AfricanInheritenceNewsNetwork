import { Fragment } from "react";
import { Link } from "react-router";

export default function Breadcrumbs({ trail, current }: { trail: { to: string; label: string }[]; current?: string }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-faint mb-6 font-sans">
      {trail.map(({ to, label }, index) => (
        <Fragment key={to}>
          {index > 0 && <span aria-hidden="true">/</span>}
          <Link to={to} className="hover:text-accent transition-colors duration-200">{label}</Link>
        </Fragment>
      ))}
      {current && (
        <>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">{current}</span>
        </>
      )}
    </nav>
  );
}
