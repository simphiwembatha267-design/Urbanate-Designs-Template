import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, Check } from "lucide-react";
import { formatPrice, type Product } from "@/data/products";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

// Standard manufacturer blank colors
export const DEFAULT_BLANK_COLORS = [
  { name: "Black", hex: "#111111", border: "border-neutral-800" },
  { name: "White", hex: "#FFFFFF", border: "border-neutral-300" },
];

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const { add, wishlist, toggleWishlist } = useStore();
  const [selectedColor, setSelectedColor] = useState("Black");

  const liked = wishlist.includes(product.id);
  const soldOut = product.stock === 0;
  const primaryImage = product.images && product.images.length > 0 ? product.images[0] : null;
  const secondaryImage = product.images && product.images.length > 1 ? product.images[1] : null;
  const quickAddSize = product.sizes[1] ?? product.sizes[0];

  return (
    <article className="group relative flex flex-col">
      {/* Product Image / Garment Canvas */}
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        className="block overflow-hidden rounded-2xl bg-surface"
      >
        <div className="relative aspect-[4/5] bg-surface">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.name}
              loading={priority ? "eager" : "lazy"}
              className="absolute inset-0 h-full w-full object-cover transition-all duration-[1100ms] [transition-timing-function:var(--ease-lux)] group-hover:scale-[1.05]"
            />
          ) : (
            <GarmentArtwork product={product} selectedColor={selectedColor} />
          )}

          {secondaryImage && (
            <img
              src={secondaryImage}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 h-full w-full scale-105 object-cover opacity-0 transition-all duration-[1100ms] [transition-timing-function:var(--ease-lux)] group-hover:scale-100 group-hover:opacity-100"
            />
          )}

          {(product.badge || soldOut || product.onSale) && (
            <span
              className={cn(
                "absolute left-4 top-4 rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] backdrop-blur",
                product.onSale
                  ? "bg-rose-600 text-white"
                  : soldOut
                  ? "bg-neutral-900/90 text-white"
                  : "bg-background/90 text-foreground"
              )}
            >
              {soldOut ? "Sold out" : product.onSale ? "Sale" : product.badge}
            </span>
          )}
        </div>
      </Link>

      {/* Wishlist Button */}
      <button
        type="button"
        aria-label={liked ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        onClick={() => toggleWishlist(product.id)}
        className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-background/80 opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100 focus-visible:opacity-100"
      >
        <Heart className={cn("h-4 w-4", liked && "fill-current")} strokeWidth={1.5} />
      </button>

      {/* Desktop Quick Add Button */}
      {!soldOut && (
        <button
          type="button"
          disabled={!quickAddSize}
          onClick={() => quickAddSize && add(product, quickAddSize, 1, selectedColor)}
          className="absolute bottom-[118px] left-1/2 hidden -translate-x-1/2 translate-y-3 rounded-full bg-primary px-7 py-3 text-[11px] uppercase tracking-[0.2em] text-primary-foreground opacity-0 shadow-lift transition-all duration-500 [transition-timing-function:var(--ease-lux)] group-hover:translate-y-0 group-hover:opacity-100 sm:block"
        >
          Quick add
        </button>
      )}

      {/* Color Selection Swatches */}
      <div className="mt-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          {DEFAULT_BLANK_COLORS.map((c) => {
            const isSelected = selectedColor === c.name;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => setSelectedColor(c.name)}
                title={`Select ${c.name}`}
                aria-label={`Select ${c.name}`}
                className={cn(
                  "relative grid h-6 w-6 place-items-center rounded-full border transition-all",
                  c.border,
                  isSelected
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-background scale-105"
                    : "opacity-80 hover:opacity-100"
                )}
                style={{ backgroundColor: c.hex }}
              >
                {isSelected && (
                  <Check
                    className={cn(
                      "h-3 w-3",
                      c.name === "White" ? "text-neutral-900" : "text-white"
                    )}
                    strokeWidth={2.5}
                  />
                )}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {selectedColor}
        </span>
      </div>

      {/* Title, Category & Price */}
      <div className="flex items-start justify-between gap-4 px-1 pt-2 pb-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">
            <Link to="/product/$slug" params={{ slug: product.slug }}>
              {product.name}
            </Link>
          </h3>
          <p className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {product.category}
          </p>
        </div>
        <div className="shrink-0 text-right">
          {product.onSale && product.salePrice ? (
            <div className="flex flex-col items-end">
              <span className="text-sm font-bold text-rose-600">{formatPrice(product.salePrice)}</span>
              <span className="text-[10px] line-through text-muted-foreground">{formatPrice(product.price)}</span>
            </div>
          ) : (
            <p className="text-sm font-semibold">{formatPrice(product.price)}</p>
          )}
        </div>
      </div>
    </article>
  );
}

export function GarmentArtwork({
  product,
  selectedColor = "Black",
}: {
  product: Product;
  selectedColor?: string;
}) {
  const garment = (() => {
    switch (product.category) {
      case "T-Shirts":
        return (
          <path d="M139 92 92 109 40 136l34 78 39-21v157h174V193l39 21 34-78-52-27-47-17c-8 25-26 39-61 39s-53-14-61-39Z" />
        );
      case "Vests":
        return (
          <path d="M147 92c8 28 24 43 53 43s45-15 53-43l42 17 20 57-42 22-18-15v177H145V173l-18 15-42-22 20-57Z" />
        );
      case "Hoodies":
        return (
          <>
            <path d="M157 92c-6-35 11-56 43-56s49 21 43 56l-18 26h-50Z" />
            <path d="m157 92-47 18-51 26 34 78 38-21v157h138V193l38 21 34-78-51-26-47-18c-8 27-24 41-43 41s-35-14-43-41Z" />
          </>
        );
      case "Jackets":
        return (
          <>
            <path d="m150 92-44 18-51 26 34 78 38-21v157h146V193l38 21 34-78-51-26-44-18c-7 25-24 39-50 39s-43-14-50-39Z" />
            <path d="M216 131v219" fill="none" stroke="currentColor" strokeWidth="6" />
          </>
        );
      case "Trousers":
        return (
          <path d="M112 74h208l-12 81-18 198h-76l-7-142-7 142h-76l-18-198Z" />
        );
      case "Beanies":
        return (
          <>
            <path d="M104 235c0-77 49-137 112-137s112 60 112 137v47H104Z" />
            <path d="M90 251h252v72H90z" />
          </>
        );
    }
  })();

  const isWhite = selectedColor.toLowerCase() === "white";

  return (
    <div
      className={cn(
        "absolute inset-0 grid place-items-center overflow-hidden transition-colors duration-300",
        isWhite ? "bg-neutral-100 dark:bg-neutral-900" : "bg-surface"
      )}
      aria-hidden="true"
    >
      <span className="absolute left-4 top-4 rounded-full border border-border bg-background/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        {product.category}
      </span>
      <svg
        viewBox="0 0 432 432"
        className={cn(
          "h-[74%] w-[74%] transition-all duration-300",
          isWhite
            ? "text-white drop-shadow-sm stroke-neutral-300 dark:stroke-neutral-700"
            : "text-foreground/15 stroke-foreground/40"
        )}
        fill="currentColor"
      >
        <g strokeWidth="5" strokeLinejoin="round">
          {garment}
        </g>
      </svg>
    </div>
  );
}



