import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Heart, Minus, Plus, Truck, Check, ShoppingBag, Layers } from "lucide-react";
import {
  findProduct,
  formatPrice,
  getColorSwatchStyle,
  products,
  BRAND_NAME,
  DEFAULT_BLANK_COLORS,
  type Product,
  type ColorVariant,
} from "@/data/products";
import { useStore } from "@/lib/store";
import { GarmentArtwork, ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/site/Reveal";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/product/$slug")({
  loader: ({ params }) => {
    const product = findProduct(params.slug);
    if (!product) throw notFound();
    return product;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "Apparel Blank"} — ${BRAND_NAME}` },
      {
        name: "description",
        content:
          loaderData?.description ?? "Manufacturer blank apparel engineered for brand decoration, screen printing & embroidery.",
      },
      { property: "og:title", content: `${loaderData?.name ?? "Apparel Blank"} — ${BRAND_NAME}` },
      { property: "og:description", content: loaderData?.description ?? "Shop apparel blanks from Urbanate Designs." },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductPage,
  errorComponent: () => <p className="p-40 text-center">Product unavailable.</p>,
  notFoundComponent: () => <p className="p-40 text-center">Product not found.</p>,
});

function ProductPage() {
  const product = Route.useLoaderData() as Product;
  const { add, wishlist, toggleWishlist, setCartOpen } = useStore();

  const colors: ColorVariant[] =
    product.colorVariants && product.colorVariants.length > 0
      ? product.colorVariants
      : DEFAULT_BLANK_COLORS;

  const [selectedColor, setSelectedColor] = useState<string>(colors[0]?.name ?? "Black");
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [recent, setRecent] = useState<string[]>([]);

  // Bulk matrix quantities state: { "Color_Size": number }
  const [bulkMatrix, setBulkMatrix] = useState<Record<string, number>>({});
  const [bulkAddedToast, setBulkAddedToast] = useState(false);

  useEffect(() => {
    setSize(null);
    setQty(1);
    setSelectedColor(colors[0]?.name ?? "Black");
    setBulkMatrix({});
    try {
      const raw = window.localStorage.getItem("ao_recent");
      const list: string[] = raw ? JSON.parse(raw) : [];
      setRecent(list.filter((s) => s !== product.slug));
      const next = [product.slug, ...list.filter((s) => s !== product.slug)].slice(0, 6);
      window.localStorage.setItem("ao_recent", JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, [product.slug]);

  const activeColorVariant = colors.find((c) => c.name === selectedColor);
  const activeHeroImage = activeColorVariant?.image || (product.images && product.images[0]) || null;

  const liked = wishlist.includes(product.id);
  const soldOut = product.stock === 0;
  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4);
  const recentProducts = recent
    .map((s) => findProduct(s))
    .filter(Boolean)
    .slice(0, 4) as Product[];

  // Bulk Matrix handlers
  const updateBulkQty = (colorName: string, sz: string, val: number) => {
    const key = `${colorName}_${sz}`;
    setBulkMatrix((prev) => {
      const next = { ...prev };
      if (val <= 0) {
        delete next[key];
      } else {
        next[key] = val;
      }
      return next;
    });
  };

  const totalBulkUnits = Object.values(bulkMatrix).reduce((sum, v) => sum + v, 0);

  const handleBulkAddToCart = () => {
    if (totalBulkUnits === 0) return;
    Object.entries(bulkMatrix).forEach(([key, q]) => {
      if (q > 0) {
        const [cName, sz] = key.split("_");
        if (sz && cName) {
          add(product, sz, q, cName);
        }
      }
    });
    setBulkMatrix({});
    setBulkAddedToast(true);
    setCartOpen(true);
    setTimeout(() => setBulkAddedToast(false), 3000);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-28 pt-28 md:px-10 md:pt-36">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        <Link to="/shop" className="link-underline">
          Shop
        </Link>
        <span className="px-2">/</span>
        <Link to="/collections" className="link-underline">
          {product.category}
        </Link>
        <span className="px-2">/</span>
        <span className="text-foreground">{product.name}</span>
      </nav>

      {/* Main Grid: Gallery on Left, Details on Right */}
      <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        {/* Gallery */}
        <div className="grid gap-4">
          <div
            className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-surface"
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
            }}
            onMouseLeave={() => setZoom(null)}
          >
            {activeHeroImage ? (
              <img
                src={activeHeroImage}
                alt={`${product.name} - ${selectedColor}`}
                className="h-full w-full object-cover transition-transform duration-500"
                style={
                  zoom
                    ? { transform: "scale(1.9)", transformOrigin: `${zoom.x}% ${zoom.y}%` }
                    : undefined
                }
              />
            ) : (
              <GarmentArtwork product={product} selectedColor={selectedColor} />
            )}

            {activeHeroImage && (
              <span className="absolute bottom-4 right-4 rounded-full bg-background/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider backdrop-blur text-muted-foreground">
                Color: {selectedColor}
              </span>
            )}
          </div>

          {/* Colorways Quick Thumbnail Preview */}
          {colors.some((c) => c.image) && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              {colors
                .filter((c) => Boolean(c.image))
                .map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    className={cn(
                      "relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all",
                      selectedColor === c.name ? "border-foreground scale-105" : "border-border opacity-70 hover:opacity-100"
                    )}
                  >
                    <img src={c.image} alt={c.name} className="h-full w-full object-cover" />
                    <span className="absolute bottom-0 inset-x-0 bg-black/60 py-0.5 text-center text-[8px] font-bold text-white uppercase">
                      {c.name}
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Product Order Box */}
        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="eyebrow">{product.category}</p>
          <h1 className="display-xl mt-2 text-[clamp(1.8rem,4vw,3.2rem)] font-bold uppercase tracking-tight">
            {product.name}
          </h1>

          <div className="mt-3 flex items-baseline gap-3">
            {product.onSale && product.salePrice ? (
              <>
                <span className="text-2xl font-bold text-rose-600">{formatPrice(product.salePrice)}</span>
                <span className="text-base line-through text-muted-foreground">{formatPrice(product.price)}</span>
                <span className="rounded-full bg-rose-600/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-600">
                  Sale
                </span>
              </>
            ) : (
              <span className="text-2xl font-bold">{formatPrice(product.price)}</span>
            )}
          </div>

          <p className="mt-2 text-xs text-muted-foreground">
            Shipping calculated at checkout. Free nationwide courier on orders over R1,500.
          </p>

          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
            {product.description}
          </p>

          {/* COLOR SELECTOR */}
          <div className="mt-8 border-t border-border pt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.2em] font-semibold text-foreground">
                COLOR <span className="text-muted-foreground">—</span>{" "}
                <span className="text-foreground">{selectedColor}</span>
              </p>
              <span className="text-[11px] text-muted-foreground">
                {colors.length} {colors.length === 1 ? "colorway" : "colorways"}
              </span>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-3">
              {colors.map((c) => {
                const isSelected = selectedColor === c.name;
                const isSplit = Boolean(c.secondaryHex || c.secondaryPattern);
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    title={c.name}
                    aria-label={`Select color ${c.name}`}
                    className={cn(
                      "relative h-9 w-9 rounded-full border transition-all",
                      c.border || "border-border",
                      isSelected
                        ? "ring-2 ring-primary ring-offset-3 ring-offset-background scale-110"
                        : "opacity-80 hover:opacity-100 hover:scale-105"
                    )}
                    style={getColorSwatchStyle(c)}
                  >
                    {isSelected && (
                      <span className="grid place-items-center h-full w-full">
                        <Check
                          className={cn(
                            "h-4 w-4",
                            isSplit
                              ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                              : c.name === "White" || c.name === "Baby Blue"
                              ? "text-neutral-900"
                              : "text-white"
                          )}
                          strokeWidth={2.5}
                        />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SIZE SELECTOR */}
          <div className="mt-8 border-t border-border pt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.2em] font-semibold text-foreground">Size</p>
              <span className="text-[11px] text-muted-foreground">Standard Blanks Fit</span>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2.5">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={cn(
                    "h-12 min-w-14 rounded-2xl border px-5 text-xs font-semibold uppercase tracking-[0.14em] transition-all",
                    size === s
                      ? "border-foreground bg-primary text-primary-foreground shadow-sm scale-105"
                      : "border-border hover:border-foreground"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* QUANTITY & ACTIONS */}
          <div className="mt-8 flex items-center gap-4">
            <div className="flex items-center rounded-2xl border border-border">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="grid h-12 w-12 place-items-center text-muted-foreground hover:text-foreground"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-semibold">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => q + 1)}
                className="grid h-12 w-12 place-items-center text-muted-foreground hover:text-foreground"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <p className={cn("text-xs uppercase tracking-[0.16em]", soldOut ? "text-destructive" : "text-muted-foreground")}>
              {soldOut ? "Sold out" : "Factory Stock Available"}
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              disabled={soldOut}
              onClick={() => {
                if (!size) {
                  setSize(product.sizes[0] ?? "M");
                  add(product, product.sizes[0] ?? "M", qty, selectedColor);
                } else {
                  add(product, size, qty, selectedColor);
                }
              }}
              className="flex h-14 w-full sm:flex-1 items-center justify-center gap-2 rounded-2xl bg-primary text-xs font-semibold uppercase tracking-[0.2em] text-primary-foreground transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" />
              {size ? `Add to bag (${selectedColor} / ${size})` : `Add to bag (${selectedColor})`}
            </button>

            <button
              type="button"
              aria-label="Save to wishlist"
              onClick={() => toggleWishlist(product.id)}
              className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-border hover:border-foreground transition-colors"
            >
              <Heart className={cn("h-5 w-5", liked && "fill-current")} strokeWidth={1.5} />
            </button>
          </div>

          <p className="mt-6 flex items-center gap-3 rounded-2xl bg-surface p-4 text-xs text-muted-foreground">
            <Truck className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            Nationwide SA courier · Durban pickup available · Waybill tracking
          </p>
        </div>
      </div>

      {/* WHOLESALE BULK ADD TO CART MATRIX */}
      <section className="mt-20 rounded-3xl border border-border bg-surface p-6 sm:p-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              <h2 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wider">
                Bulk Add to Cart
              </h2>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Order blank garments in volume across multiple colors and sizes in one go.
            </p>
          </div>

          {totalBulkUnits > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                {totalBulkUnits} {totalBulkUnits === 1 ? "unit" : "units"} selected
              </span>
              <button
                type="button"
                onClick={handleBulkAddToCart}
                className="rounded-full bg-foreground px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-background shadow-lift transition-transform hover:scale-105 active:scale-95"
              >
                Add to Cart
              </button>
            </div>
          )}
        </div>

        {/* Matrix Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="py-3 pr-4 font-semibold">Colorway</th>
                {product.sizes.map((sz) => (
                  <th key={sz} className="py-3 px-3 text-center font-semibold">
                    {sz}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {colors.map((c) => (
                <tr key={c.name} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border border-border"
                        style={getColorSwatchStyle(c)}
                      />
                      <span className="font-medium text-foreground">{c.name}</span>
                    </div>
                  </td>

                  {product.sizes.map((sz) => {
                    const key = `${c.name}_${sz}`;
                    const currentVal = bulkMatrix[key] || 0;
                    return (
                      <td key={sz} className="py-3.5 px-2 text-center">
                        <input
                          type="number"
                          min={0}
                          placeholder="0"
                          value={currentVal > 0 ? currentVal : ""}
                          onChange={(e) => updateBulkQty(c.name, sz, parseInt(e.target.value, 10) || 0)}
                          className={cn(
                            "h-9 w-14 rounded-lg border text-center font-semibold outline-none transition-colors",
                            currentVal > 0
                              ? "border-foreground bg-foreground text-background"
                              : "border-border bg-background text-foreground focus:border-foreground"
                          )}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bulk Matrix Bottom Action Bar */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border pt-6">
          <p className="text-xs text-muted-foreground">
            Enter required quantities in the size columns above, then tap Add to Cart.
          </p>

          <div className="flex items-center gap-3">
            {bulkAddedToast && (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                <Check className="h-4 w-4" /> Added to bag!
              </span>
            )}
            <button
              type="button"
              disabled={totalBulkUnits === 0}
              onClick={handleBulkAddToCart}
              className="rounded-full bg-foreground px-8 py-3 text-xs font-bold uppercase tracking-widest text-background shadow-lift transition-transform hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
            >
              Add to Cart {totalBulkUnits > 0 ? `(${totalBulkUnits})` : ""}
            </button>
          </div>
        </div>
      </section>

      {/* Related Blanks */}
      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="display-xl mb-8 text-[clamp(1.4rem,3.5vw,2.5rem)] font-bold uppercase tracking-tight">
            More Blank Styles
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
            {related.map((p, i) => (
              <Reveal key={p.id} delay={i * 80}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="mt-20">
          <h2 className="eyebrow">Recently viewed</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

