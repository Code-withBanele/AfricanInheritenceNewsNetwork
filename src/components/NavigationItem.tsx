import { NavLink } from "react-router";
import type { NavigationLink } from "@/types/api";

interface NavigationItemProps {
  link: NavigationLink;
  className: (isActive: boolean) => string;
  onClick?: () => void;
}

/** A menu link from the CMS, which may point inside or outside the site. */
export default function NavigationItem({ link, className, onClick }: NavigationItemProps) {
  if (!link.url.startsWith("/")) {
    return (
      <a href={link.url} onClick={onClick} className={className(false)}>
        {link.label}
      </a>
    );
  }
  return (
    <NavLink to={link.url} end={link.url === "/"} onClick={onClick} className={({ isActive }) => className(isActive)}>
      {link.label}
    </NavLink>
  );
}
