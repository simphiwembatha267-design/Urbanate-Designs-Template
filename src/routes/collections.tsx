import { createFileRoute, Link } from "@tanstack/react-router";
import { GarmentArtwork } from "@/components/site/ProductCard";
import { categories, products } from "@/data/products";

export const Route = createFileRoute("/collections")({
  head: () => ({
    meta: [
      { title: "Blank Apparel Categories — Your Brand Clothing" },
      {
        name: "description",
        content: "Browse the Your Brand Clothing range of blank T-shirts, vests, hoodies, jackets, trousers and beanies.",
      },
      { property: "og:title", content: "Blank Apparel Categories — Your Brand Clothing" },
      { property: "og:description", content: "Choose a blank apparel category and shop online." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Collections,
});

function Collections() {
  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-20 pt-28 md:px-10 md:pt-36">
      <header className="border-b border-border pb-7">
        <p className="eyebrow">Your Brand Clothing</p>
        <h1 className="display-xl mt-3 text-[clamp(2rem,6vw,4rem)]">Blank apparel</h1>
      </header>

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">
        {categories.map((category) => {
          const product = products.find((item) => item.category === category);
          if (!product) return null;

          const count = products.filter((item) => item.category === category).length;

          return (
            <Link
              key={category}
              to="/shop"
              search={{ category }}
              className="group block overflow-hidden rounded-xl border border-border"
              aria-label={`Shop ${category}`}
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-surface">
                <GarmentArtwork product={product} />
              </div>
              <div className="flex items-center justify-between gap-3 p-4">
                <h2 className="font-display text-sm font-bold uppercase">{category}</h2>
                <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  {count} {count === 1 ? "style" : "styles"}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}