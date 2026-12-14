import { createBrowserRouter, type RouteObject } from "react-router";
import ErrorPage from "./components/ErrorPage";
import Layout from "./components/Layout";
import { SITE_ROUTE } from "./lib/hooks";
import {
  articleLoader,
  articlesLoader,
  authorLoader,
  categoryLoader,
  homeLoader,
  pageLoader,
  previewLoader,
  searchLoader,
  seriesLoader,
  siteLoader,
  sitemapLoader,
} from "./lib/loaders";
import ArticlePage from "./pages/ArticlePage";
import ArticlesPage from "./pages/ArticlesPage";
import AuthorPage from "./pages/AuthorPage";
import CategoriesPage from "./pages/CategoriesPage";
import CategoryPage from "./pages/CategoryPage";
import CmsPage from "./pages/CmsPage";
import FeedbackPage from "./pages/FeedbackPage";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import SearchPage from "./pages/SearchPage";
import SeriesPage from "./pages/SeriesPage";
import SitemapPage from "./pages/SitemapPage";

const pages: RouteObject[] = [
  { index: true, loader: homeLoader, Component: Home },
  { path: "articles", loader: articlesLoader, Component: ArticlesPage },
  { path: "articles/:slug", loader: articleLoader, Component: ArticlePage },
  { path: "preview/:slug", loader: previewLoader, element: <ArticlePage preview /> },
  { path: "categories", Component: CategoriesPage },
  { path: "categories/:slug", loader: categoryLoader, Component: CategoryPage },
  { path: "authors/:slug", loader: authorLoader, Component: AuthorPage },
  { path: "manona-trilogy", loader: seriesLoader("manona-trilogy"), Component: SeriesPage },
  { path: "manona-trilogy/:slug", loader: articleLoader, Component: ArticlePage },
  { path: "series/:series", loader: seriesLoader(), Component: SeriesPage },
  { path: "series/:series/:slug", loader: articleLoader, Component: ArticlePage },
  { path: "search", loader: searchLoader, Component: SearchPage },
  { path: "feedback", Component: FeedbackPage },
  { path: "sitemap", loader: sitemapLoader, Component: SitemapPage },
  // About, Privacy and any page added in the CMS. Keep after the fixed addresses.
  { path: ":page", loader: pageLoader, Component: CmsPage },
  { path: "*", Component: NotFound },
];

export const router = createBrowserRouter(
  [
    {
      id: SITE_ROUTE,
      path: "/",
      loader: siteLoader,
      // Settings and menus are loaded once per visit, not on every click.
      shouldRevalidate: () => false,
      Component: Layout,
      ErrorBoundary: ErrorPage,
      HydrateFallback: () => <div className="min-h-screen bg-paper" aria-busy="true" />,
      // The inner boundary keeps the header and footer when one page fails.
      children: [{ ErrorBoundary: ErrorPage, children: pages }],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);
