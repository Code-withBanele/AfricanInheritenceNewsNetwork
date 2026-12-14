import type { LoaderFunctionArgs } from "react-router";
import type { Article, ArticleSummary, AuthorProfile, Homepage, Page, Paginated, Series, Site } from "@/types/api";
import { api } from "./api";

export const ARTICLES_PER_PAGE = 20;

const pageNumber = (url: string) => Math.max(1, Number.parseInt(new URL(url).searchParams.get("page") ?? "1", 10) || 1);

export const siteLoader = ({ request }: LoaderFunctionArgs) => api.one<Site>("/site", request.signal);

export const homeLoader = ({ request }: LoaderFunctionArgs) => api.one<Homepage>("/home", request.signal);

export async function articlesLoader({ request }: LoaderFunctionArgs) {
  const page = pageNumber(request.url);
  const [articles, series] = await Promise.all([
    api.list<Paginated<ArticleSummary>>(
      `/articles?standalone=true&limit=${ARTICLES_PER_PAGE}&page=${page}`,
      request.signal,
    ),
    api.one<Series[]>("/series", request.signal),
  ]);
  return { articles, series: series.filter((item) => item.parts.length > 0) };
}

export const articleLoader = ({ params, request }: LoaderFunctionArgs) =>
  api.one<Article>(`/articles/${encodeURIComponent(params.slug!)}`, request.signal);

export const previewLoader = ({ params, request }: LoaderFunctionArgs) =>
  api.preview<Article>(
    `/preview/articles/${encodeURIComponent(params.slug!)}`,
    new URL(request.url).searchParams.get("token") ?? "",
    request.signal,
  );

export const categoryLoader = ({ params, request }: LoaderFunctionArgs) =>
  api.list<Paginated<ArticleSummary>>(
    `/articles?category=${encodeURIComponent(params.slug!)}&limit=${ARTICLES_PER_PAGE}&page=${pageNumber(request.url)}`,
    request.signal,
  );

export const seriesLoader =
  (fixedSlug?: string) =>
  ({ params, request }: LoaderFunctionArgs) =>
    api.one<Series>(`/series/${encodeURIComponent(fixedSlug ?? params.series!)}`, request.signal);

export const authorLoader = ({ params, request }: LoaderFunctionArgs) =>
  api.one<AuthorProfile>(`/authors/${encodeURIComponent(params.slug!)}`, request.signal);

export const pageLoader = ({ params, request }: LoaderFunctionArgs) =>
  api.one<Page>(`/pages/${encodeURIComponent(params.page!)}`, request.signal);

export async function searchLoader({ request }: LoaderFunctionArgs) {
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  if (!query) return { query, results: null };
  const results = await api.list<Paginated<ArticleSummary>>(
    `/search?limit=${ARTICLES_PER_PAGE}&page=${pageNumber(request.url)}&q=${encodeURIComponent(query)}`,
    request.signal,
  );
  return { query, results };
}

export async function sitemapLoader({ request }: LoaderFunctionArgs) {
  const [articles, series, pages] = await Promise.all([
    api.list<Paginated<ArticleSummary>>("/articles?standalone=true&limit=50", request.signal),
    api.one<Series[]>("/series", request.signal),
    api.one<{ slug: string; title: string }[]>("/pages", request.signal),
  ]);
  return { articles: articles.data, total: articles.meta.total, series, pages };
}
