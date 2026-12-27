import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/site/ProductCard";
import { categories, formatPrice, getLiveCategories } from "@/data/products";
import { useStore } from "@/lib/store";

// ── Edit your top info strips here ──────────────────────────────────────────
const TURNAROUND_TEXT = "Made to order in 10–14 working days";
const FREE_SHIPPING_THRESHOLD = 1500;

// Set to false whenever you want to hide the green notice strip
const SHOW_NOTICE_BANNER = true;
const NOTICE_BANNER_TEXT =
  "Same-week dispatch on in-stock blanks. WhatsApp us for bulk orders.";
// ────────────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Urbanate Designs — Blanks & Originals" },
      {
        name: "description",
        content:
          "Urbanate Designs in Durban: premium blank apparel for clothing brands and screen printers, plus our Urbanate Originals line.",
      },
      { property: "og:title", content: "Urbanate Designs — Blanks & Originals" },
      {
        property: "og:description",
        content: "Browse blank apparel styles and the Urbanate Originals collection.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

type CollectionTab = "blanks" | "originals";

function Home() {
  const { catalog, subtotal } = useStore();
  const [activeTab, setActiveTab] = useState<CollectionTab>("blanks");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [allCategories, setAllCategories] = useState<string[]>(() =>
    typeof window !== "undefined" ? getLiveCategories() : [...categories]
  );

  useEffect(() => {
    const handleUpdate = () => {
      setAllCategories(getLiveCategories());
    };
    window.addEventListener("urbanate_custom_products_updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("urbanate_custom_products_updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  // Free shipping calculation against the store threshold
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  // Separate Blanks from Originals
  const collectionProducts = catalog.filter((product) => {
    if (activeTab === "originals") {
      return product.productType === "original";
    }
    return product.productType !== "original";
  });

  // Filter by category within the chosen tab
  const visibleProducts =
    selectedCategory === "All"
      ? collectionProducts
      : collectionProducts.filter((product) => product.category === selectedCategory);

  return (
    <div className="pt-20 sm:pt-24">
      {/* Top Info Strips */}
      <div className="w-full">
        {/* 1. Turnaround Announcement Strip */}
        <div className="bg-primary px-4 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-foreground">
          {TURNAROUND_TEXT}
        </div>

        {/* 2. Live Free-Shipping Strip */}
        <div className="relative overflow-hidden border-b border-border bg-surface px-4 py-2.5 text-center text-xs text-foreground">
          {subtotal === 0 ? (
            <span>
              Free shipping on orders over{" "}
              <strong className="font-bold">{formatPrice(FREE_SHIPPING_THRESHOLD)}</strong>
            </span>
          ) : remainingForFreeShipping > 0 ? (
            <span>
              Spend{" "}
              <strong className="font-bold">
                {formatPrice(remainingForFreeShipping)}
              </strong>{" "}
              more for free shipping
            </span>
          ) : (
            <span className="font-semibold">
              You have unlocked free shipping on this order
            </span>
          )}

          {subtotal > 0 && (
            <div
              className="absolute inset-x-0 bottom-0 h-0.5 bg-border"
              aria-hidden="true"
            >
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${shippingProgress}%` }}
              />
            </div>
          )}
        </div>

        {/* 3. Optional Notice Strip (closures, dispatch updates, promos) */}
        {SHOW_NOTICE_BANNER && (
          <div className="bg-emerald-950 px-4 py-2.5 text-center text-xs font-medium leading-snug text-emerald-50">
            {NOTICE_BANNER_TEXT}
          </div>
        )}
      </div>

      {/* Main Catalog Section */}
      <section className="mx-auto max-w-[1600px] px-5 pb-16 pt-6 md:px-10 md:pb-20 md:pt-8">
        <header className="flex flex-col gap-4 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">
              {activeTab === "blanks" ? "Apparel Blanks For Your Brand" : "In-House Label"}
            </p>
            <h1 className="display-xl mt-2 text-[clamp(2rem,6vw,3.75rem)]">
              {activeTab === "blanks" ? "Shop Blanks" : "Urbanate Originals"}
            </h1>
          </div>

          {/* Blanks | Originals Switcher */}
          <div className="inline-flex shrink-0 items-center rounded-full border border-border bg-muted/40 p-1 backdrop-blur">
            <button
              type="button"
              onClick={() => {
                setActiveTab("blanks");
                setSelectedCategory("All");
              }}
              className={`h-9 rounded-full px-5 text-[11px] font-bold uppercase tracking-[0.14em] transition-all ${
                activeTab === "blanks"
                  ? "bg-foreground text-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Blanks
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("originals");
                setSelectedCategory("All");
              }}
              className={`h-9 rounded-full px-5 text-[11px] font-bold uppercase tracking-[0.14em] transition-all ${
                activeTab === "originals"
                  ? "bg-foreground text-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Urbanate Originals
            </button>
          </div>
        </header>

        {/* Category Pills */}
        <nav
          aria-label="Filter by product type"
          className="sticky top-20 z-30 -mx-5 flex gap-2 overflow-x-auto bg-background/95 px-5 py-3 backdrop-blur sm:top-24 md:mx-0 md:px-0"
        >
          <Button
            type="button"
            variant={selectedCategory === "All" ? "default" : "outline"}
            aria-pressed={selectedCategory === "All"}
            onClick={() => setSelectedCategory("All")}
            className="h-10 shrink-0 rounded-full px-5 text-[11px] uppercase tracking-[0.16em]"
          >
            All ({collectionProducts.length})
          </Button>
          {allCategories.map((category) => {
            const count = collectionProducts.filter((p) => p.category === category).length;
            return (
              <Button
                key={category}
                type="button"
                variant={selectedCategory === category ? "default" : "outline"}
                aria-pressed={selectedCategory === category}
                onClick={() => setSelectedCategory(category)}
                className="h-10 shrink-0 rounded-full px-5 text-[11px] uppercase tracking-[0.16em]"
              >
                {category} {count > 0 && <span className="opacity-60">({count})</span>}
              </Button>
            );
          })}
        </nav>

        {/* Products Grid or Empty Originals State */}
        {visibleProducts.length > 0 ? (
          <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3 lg:gap-x-8 2xl:grid-cols-4">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-2xl border border-dashed border-border p-12 text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-foreground">
              {activeTab === "originals"
                ? "No Urbanate Originals listed yet"
                : "No blanks found in this category"}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {activeTab === "originals"
                ? "Items tagged as Urbanate Originals in your admin dashboard will display here."
                : "Select another category above or tap All to view available styles."}
            </p>
            {activeTab === "originals" && (
              <Button
                type="button"
                onClick={() => setActiveTab("blanks")}
                className="mt-4 rounded-full px-6 text-xs uppercase tracking-wider"
              >
                Back to Blanks
              </Button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}


