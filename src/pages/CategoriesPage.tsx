import { Link } from "react-router";
import { usePageTitle, useSite } from "@/lib/hooks";

export default function CategoriesPage() {
  const { categories } = useSite();
  usePageTitle("Categories");

  return (
    <div className="bg-paper">
      <div className="page-container pt-8 md:pt-12 pb-20">
        <p className="text-muted text-xs font-semibold mb-4 font-sans">Browse</p>
        <h1 className="font-serif font-semibold tracking-[-0.02em] text-4xl md:text-5xl leading-tight mb-6">Categories</h1>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-px">
          {categories.map((category) => (
            <Link
              key={category.slug}
              to={`/categories/${category.slug}`}
              className="group outline outline-1 outline-line p-8 md:p-10 hover:bg-surface transition-colors duration-200"
            >
              <h2 className="font-serif text-2xl md:text-3xl leading-tight mb-4 transition-colors duration-200 group-hover:text-accent">
                {category.name}
              </h2>
              <p className="text-faint text-xs font-sans">
                {category.articleCount} article{category.articleCount !== 1 ? "s" : ""}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
