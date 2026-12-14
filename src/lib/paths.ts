/** The Manona Trilogy was published at a top-level address, which is kept. */
const TOP_LEVEL_SERIES = new Set(["manona-trilogy"]);

export const articlePath = (slug: string) => `/articles/${slug}`;

export const seriesPath = (slug: string) => (TOP_LEVEL_SERIES.has(slug) ? `/${slug}` : `/series/${slug}`);
