import type { Site } from "../src/types/api";

const COLOURS = ["background", "surface", "text", "muted", "border", "accent", "inverse"] as const;
const HEX = /^#[0-9a-f]{6}$/i;

const FALLBACK = { heading: "Georgia, serif", body: "system-ui, sans-serif" };
/** Google Fonts requests. Only names listed here can ever reach the page. */
const FONTS: Record<string, string> = {
  "DM Serif Display": "DM+Serif+Display:ital@0;1",
  "Playfair Display": "Playfair+Display:ital,wght@0,400..700;1,400..700",
  "Libre Baskerville": "Libre+Baskerville:ital,wght@0,400;0,700;1,400",
  Newsreader: "Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..700",
  Lora: "Lora:ital,wght@0,400..700;1,400..700",
  "Source Serif 4": "Source+Serif+4:ital,wght@0,300..700;1,300..700",
  Merriweather: "Merriweather:ital,wght@0,300;0,400;0,700;1,400",
  Inter: "Inter:wght@300;400;500;600",
  "Source Sans 3": "Source+Sans+3:ital,wght@0,300..700;1,300..700",
  "Work Sans": "Work+Sans:ital,wght@0,300..700;1,300..700",
  "IBM Plex Sans": "IBM+Plex+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400",
};

export type ThemeRow = Record<string, unknown>;

export const THEME_FIELDS = ["heading_font", "body_font", "story_font", ...COLOURS.flatMap((c) => [`light_${c}`, `dark_${c}`])];

function palette(row: ThemeRow, mode: "light" | "dark"): string {
  return COLOURS.map((name) => [name, row[`${mode}_${name}`]] as const)
    .filter((entry): entry is [typeof entry[0], string] => typeof entry[1] === "string" && HEX.test(entry[1]))
    .map(([name, value]) => `--ahnn-${name}:${value};`)
    .join("");
}

const pickFont = (value: unknown, fallback: string) => (typeof value === "string" && value in FONTS ? value : fallback);

export function buildTheme(row: ThemeRow = {}): Site["theme"] {
  const heading = pickFont(row.heading_font, "Newsreader");
  const body = pickFont(row.body_font, "Inter");
  const story = pickFont(row.story_font, "Newsreader");
  const families = [...new Set([heading, body, story])].map((name) => `family=${FONTS[name]}`).join("&");
  return {
    css:
      `html:root{${palette(row, "light")}--ahnn-font-heading:"${heading}",${FALLBACK.heading};--ahnn-font-body:"${body}",${FALLBACK.body};--ahnn-font-story:"${story}",${FALLBACK.heading};}` +
      `html:root[data-theme="dark"]{${palette(row, "dark")}}`,
    fontsUrl: `https://fonts.googleapis.com/css2?${families}&display=swap`,
  };
}
