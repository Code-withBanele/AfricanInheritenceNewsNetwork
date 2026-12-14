export interface Config {
  directusUrl: string;
  directusToken: string;
  previewSecret: string;
  /** Public address of the website. Empty means "use the address of the request". */
  siteUrl: string;
}

export type Environment = Partial<Record<"DIRECTUS_URL" | "DIRECTUS_TOKEN" | "PREVIEW_SECRET" | "SITE_URL", string>>;

const trimSlash = (value = "") => value.trim().replace(/\/+$/, "");

/** Hosts show addresses without "https://", so add it when it is missing. */
function toAddress(value?: string): string {
  const address = trimSlash(value);
  return !address || /^https?:\/\//i.test(address) ? address : `https://${address}`;
}

export function readConfig(env: Environment): Config {
  return {
    directusUrl: toAddress(env.DIRECTUS_URL),
    directusToken: env.DIRECTUS_TOKEN?.trim() ?? "",
    previewSecret: env.PREVIEW_SECRET?.trim() ?? "",
    siteUrl: toAddress(env.SITE_URL),
  };
}
