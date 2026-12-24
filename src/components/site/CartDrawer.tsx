import { Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from "lucide-react";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { formatPrice, getColorSwatchStyle, products } from "@/data/products";
import { GarmentArtwork } from "@/components/site/ProductCard";
import { cn } from "@/lib/utils";

export function CartDrawer() {
  const { cartOpen, setCartOpen, lines, setQty, remove, subtotal, catalog } = useStore();
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState(0);

  const activeCatalog = catalog?.length ? catalog : products;
  const shipping = subtotal > 1500 || subtotal === 0 ? 0 : 95;
  const total = Math.max(0, subtotal - applied) + shipping;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
        className={cn(
          "fixed inset-0 z-[60] bg-black/60 backdrop-blur-[2px] transition-opacity duration-300",
          cartOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      {/* Drawer Panel */}
      <aside
        aria-label="Shopping cart"
        className={cn(
          "fixed right-0 top-0 z-[61] flex h-dvh w-full max-w-[460px] flex-col bg-background shadow-2xl transition-transform duration-500 ease-out",
          cartOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-black uppercase tracking-[0.24em]">
              Your Bag
            </h2>
            {lines.length > 0 && (
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-bold text-muted-foreground border border-border">
                {lines.reduce((sum, l) => sum + l.qty, 0)} items
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label="Close cart"
            onClick={() => setCartOpen(false)}
            className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6">
          {lines.length === 0 ? (
            /* Clean Empty Cart State */
            <div className="flex h-full flex-col items-center justify-center px-4 py-12 text-center">
              <div className="relative mb-5 grid h-20 w-20 place-items-center rounded-2xl border border-border/80 bg-surface/70 text-muted-foreground shadow-xs">
                <ShoppingBag className="h-9 w-9 text-muted-foreground/75" strokeWidth={1.25} />
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-background border border-border text-[10px] font-bold text-muted-foreground">
                  0
                </span>
              </div>

              <h3 className="font-display text-sm font-bold uppercase tracking-[0.2em] text-foreground">
                Your Bag Is Empty
              </h3>
              <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-muted-foreground">
                No blank apparel items added yet. Explore our Durban workshop styles to start your batch or sample order.
              </p>

              <div className="mt-6 flex flex-col gap-2.5 w-full max-w-[240px]">
                <Link
                  to="/"
                  onClick={() => setCartOpen(false)}
                  className="flex h-11 items-center justify-center gap-2 rounded-full bg-foreground text-background text-xs font-bold uppercase tracking-[0.18em] shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>Explore Blanks</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/shop"
                  onClick={() => setCartOpen(false)}
                  className="flex h-10 items-center justify-center rounded-full border border-border bg-surface text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  All Categories
                </Link>
              </div>
            </div>
          ) : (
            /* Active Bag Items */
            <ul className="divide-y divide-border">
              {lines.map((l) => {
                const p = activeCatalog.find((x) => x.id === l.id) ?? products.find((x) => x.id === l.id);
                if (!p) return null;

                const colorName = l.color || "Black";
                const colorVariant = p.colorVariants?.find(
                  (c) => c.name.toLowerCase() === colorName.toLowerCase()
                );
                const displayImage = colorVariant?.image || p.images?.[0];
                const unitPrice = p.onSale && p.salePrice ? p.salePrice : p.price;
                const lineTotal = unitPrice * l.qty;

                return (
                  <li
                    key={`${l.id}-${l.size}-${colorName}`}
                    className="flex gap-4 py-5"
                  >
                    {/* Thumbnail: Real Photo or Garment Vector Fallback */}
                    <Link
                      to="/product/$slug"
                      params={{ slug: p.slug }}
                      onClick={() => setCartOpen(false)}
                      className="group relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-border/80 bg-surface"
                    >
                      {displayImage ? (
                        <img
                          src={displayImage}
                          alt={`${p.name} - ${colorName}`}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center p-2">
                          <GarmentArtwork product={p} selectedColor={colorName} />
                        </div>
                      )}
                    </Link>

                    {/* Garment Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            to="/product/$slug"
                            params={{ slug: p.slug }}
                            onClick={() => setCartOpen(false)}
                            className="block truncate text-sm font-bold tracking-tight hover:underline"
                          >
                            {p.name}
                          </Link>
                          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                            {p.category}
                          </span>
                        </div>

                        {/* Price */}
                        <div className="text-right">
                          <p className="text-sm font-bold tracking-tight">
                            {formatPrice(lineTotal)}
                          </p>
                          {l.qty > 1 && (
                            <p className="text-[10px] text-muted-foreground">
                              {formatPrice(unitPrice)} ea
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Variant Badges: Color Swatch + Size */}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium">
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/20 shadow-xs shrink-0"
                            style={getColorSwatchStyle(colorVariant)}
                          />
                          <span>{colorName}</span>
                        </span>

                        <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-bold">
                          Size {l.size}
                        </span>
                      </div>

                      {/* Stepper & Remove */}
                      <div className="mt-3.5 flex items-center justify-between">
                        <div className="flex items-center rounded-full border border-border bg-surface shadow-xs">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => setQty(l.id, l.size, l.qty - 1, colorName)}
                            className="grid h-8 w-8 place-items-center rounded-l-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold tabular-nums">
                            {l.qty}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => setQty(l.id, l.size, l.qty + 1, colorName)}
                            className="grid h-8 w-8 place-items-center rounded-r-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => remove(l.id, l.size, colorName)}
                          className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Drawer Footer / Subtotal & Checkout */}
        {lines.length > 0 && (
          <div className="border-t border-border bg-surface/50 px-6 py-5">
            <div className="flex gap-2">
              <input
                value={promo}
                onChange={(e) => setPromo(e.target.value)}
                placeholder="Promo code (e.g. SAVE10)"
                aria-label="Promo code"
                className="h-10 flex-1 rounded-full border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
              />
              <button
                type="button"
                onClick={() => setApplied(promo.trim().toUpperCase() === "SAVE10" ? subtotal * 0.1 : 0)}
                className="h-10 rounded-full border border-border bg-background px-4 text-[11px] font-bold uppercase tracking-[0.16em] hover:bg-foreground hover:text-background transition-colors"
              >
                Apply
              </button>
            </div>

            <dl className="mt-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="font-semibold">{formatPrice(subtotal)}</dd>
              </div>
              {applied > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                  <dt>Discount (10%)</dt>
                  <dd>−{formatPrice(applied)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Delivery (Nationwide)</dt>
                <dd className="font-semibold">
                  {shipping === 0 ? "Free (over R 1,500)" : formatPrice(shipping)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-border pt-2.5 font-display text-sm font-black uppercase tracking-wider">
                <dt>Total</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
            </dl>

            <Link
              to="/checkout"
              onClick={() => setCartOpen(false)}
              className="mt-4 flex h-12 w-full items-center justify-center rounded-full bg-primary text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground shadow-md transition-transform hover:scale-[1.02]"
            >
              Proceed to Checkout →
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}

