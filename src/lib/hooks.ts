import { useEffect } from "react";
import { useRouteLoaderData } from "react-router";
import type { Site } from "@/types/api";

export const SITE_ROUTE = "site";

/** Site-wide settings. Available anywhere inside the layout. */
export function useSite(): Site {
  const site = useRouteLoaderData<Site>(SITE_ROUTE);
  if (!site) throw new Error("useSite must be used inside the site layout.");
  return site;
}

export function usePageTitle(title?: string) {
  const site = useRouteLoaderData<Site>(SITE_ROUTE);
  const name = site?.name ?? "African Heritage News Network";
  useEffect(() => {
    document.title = title ? `${title} | ${name}` : name;
  }, [title, name]);
}

/** Applies the CMS theme when the server has not already put it in the page. */
export function useTheme({ css, fontsUrl }: Site["theme"]) {
  useEffect(() => {
    let style = document.getElementById("ahnn-theme");
    if (!style) {
      style = document.createElement("style");
      style.id = "ahnn-theme";
      document.head.append(style);
    }
    if (style.textContent !== css) style.textContent = css;

    let fonts = document.getElementById("ahnn-fonts") as HTMLLinkElement | null;
    if (!fonts) {
      fonts = document.createElement("link");
      fonts.id = "ahnn-fonts";
      fonts.rel = "stylesheet";
      document.head.append(fonts);
    }
    if (fonts.href !== fontsUrl) fonts.href = fontsUrl;
  }, [css, fontsUrl]);
}
