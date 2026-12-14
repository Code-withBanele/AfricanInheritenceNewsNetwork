import { Link, useLoaderData, useParams } from "react-router";
import ArticleList from "@/components/ArticleList";
import Breadcrumbs from "@/components/Breadcrumbs";
import Pagination from "@/components/Pagination";
import { usePageTitle, useSite } from "@/lib/hooks";
import type { categoryLoader } from "@/lib/loaders";
import NotFound from "./NotFound";

export default function CategoryPage() {
  const { slug } = useParams();
  const { categories } = useSite();
  const { data, meta } = useLoaderData<typeof categoryLoader>();
  const category = categories.find((item) => item.slug === slug);
  usePageTitle(category?.name);
  if (!category) return <NotFound />;

  return (
    <div className="bg-paper">
      <div className="page-container pt-8 md:pt-12 pb-20">
        <Breadcrumbs trail={[{ to: "/", label: "Home" }, { to: "/categories", label: "Categories" }]} current={category.name} />
        <p className="text-accent text-xs font-semibold mb-2 mt-10 font-sans">Category</p>
        <h1 className="font-serif font-semibold tracking-[-0.02em] text-4xl md:text-5xl leading-tight mb-4">{category.name}</h1>
        {category.description && <p className="text-soft text-lg leading-relaxed mb-4 max-w-2xl font-sans">{category.description}</p>}
        <p className="text-muted text-sm mb-14 font-sans">{meta.total} article{meta.total !== 1 ? "s" : ""}</p>

        <div className="flex flex-wrap gap-3 mb-8">
          {categories.filter((item) => item.slug !== slug).map((item) => (
            <Link
              key={item.slug}
              to={`/categories/${item.slug}`}
              className="text-xs border border-line px-4 py-2 text-muted hover:border-accent hover:text-accent transition-colors duration-200 font-sans"
            >
              {item.name}
            </Link>
          ))}
        </div>

        <ArticleList articles={data} showCategory={false} />
        <Pagination meta={meta} />
      </div>
    </div>
  );
}
