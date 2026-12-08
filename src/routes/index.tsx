import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/site/ProductCard";
import { categories, products } from "@/data/products";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Your Brand Blanks — Apparel Ready for Your Label" },
      {
        name: "description",
        content:
          "Shop blank T-shirts, vests, hoodies, jackets, trousers and beanies from Your Brand Clothing.",
      },
      { property: "og:title", content: "Your Brand Blanks — Apparel Ready for Your Label" },
      {
        property: "og:description",
        content: "Browse blank apparel by product type and order through the online store.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

type CategoryFilter = "All" | (typeof categories)[number];

function Home() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("All");
  const visibleProducts =
    selectedCategory === "All"
      ? products
      : products.filter((product) => product.category === selectedCategory);

  return (
    <section className="mx-auto max-w-[1600px] px-5 pb-16 pt-24 md:px-10 md:pb-20 md:pt-28">
      <header className="flex items-end justify-between gap-4 pb-5 pt-4">
        <div>
          <p className="eyebrow">Blank apparel</p>
          <h1 className="display-xl mt-3 text-[clamp(2rem,6vw,4rem)]">Shop blanks</h1>
        </div>
        <p className="mb-1 shrink-0 text-[11px] uppercase tracking-[0.16em] text-muted-foreground" aria-live="polite">
          {visibleProducts.length} styles
        </p>
      </header>

      <nav
        aria-label="Filter by product type"
        className="sticky top-16 z-30 -mx-5 flex gap-2 overflow-x-auto bg-background/95 px-5 py-3 backdrop-blur md:top-20 md:mx-0 md:px-0"
      >
        <Button
          type="button"
          variant={selectedCategory === "All" ? "default" : "outline"}
          aria-pressed={selectedCategory === "All"}
          onClick={() => setSelectedCategory("All")}
          className="h-10 shrink-0 rounded-full px-5 text-[11px] uppercase tracking-[0.16em]"
        >
          All
        </Button>
        {categories.map((category) => (
          <Button
            key={category}
            type="button"
            variant={selectedCategory === category ? "default" : "outline"}
            aria-pressed={selectedCategory === category}
            onClick={() => setSelectedCategory(category)}
            className="h-10 shrink-0 rounded-full px-5 text-[11px] uppercase tracking-[0.16em]"
          >
            {category}
          </Button>
        ))}
      </nav>

      <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3 lg:gap-x-8 2xl:grid-cols-4">
        {visibleProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}