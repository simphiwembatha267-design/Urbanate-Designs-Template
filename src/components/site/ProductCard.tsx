import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { formatPrice, type Product } from "@/data/products";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const { add, wishlist, toggleWishlist } = useStore();
  const liked = wishlist.includes(product.id);
  const soldOut = product.stock === 0;
  const primaryImage = product.images[0];
  const secondaryImage = product.images[1];
  const quickAddSize = product.sizes[1] ?? product.sizes[0];

  return (
    <article className="group relative">
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        className="block overflow-hidden rounded-2xl bg-surface"
      >
        <div className="relative aspect-[4/5]">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.name}
              loading={priority ? "eager" : "lazy"}
              className="absolute inset-0 h-full w-full object-cover transition-all duration-[1100ms] [transition-timing-function:var(--ease-lux)] group-hover:scale-[1.06] group-hover:opacity-0"
            />
          ) : (
            <GarmentArtwork product={product} />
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
          {(product.badge || soldOut) && (
            <span className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em]">
              {soldOut ? "Sold out" : product.badge}
            </span>
          )}
        </div>
      </Link>

      <button
        type="button"
        aria-label={liked ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        onClick={() => toggleWishlist(product.id)}
        className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-background/80 opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100 focus-visible:opacity-100"
      >
        <Heart className={cn("h-4 w-4", liked && "fill-current")} strokeWidth={1.5} />
      </button>

      {!soldOut && (
        <button
          type="button"
          disabled={!quickAddSize}
          onClick={() => quickAddSize && add(product, quickAddSize)}
          className="absolute bottom-[92px] left-1/2 hidden -translate-x-1/2 translate-y-3 rounded-full bg-primary px-7 py-3 text-[11px] uppercase tracking-[0.2em] text-primary-foreground opacity-0 shadow-lift transition-all duration-500 [transition-timing-function:var(--ease-lux)] group-hover:translate-y-0 group-hover:opacity-100 sm:block"
        >
          Quick add
        </button>
      )}

      <div className="flex items-start justify-between gap-4 px-1 py-4">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">
            <Link to="/product/$slug" params={{ slug: product.slug }}>
              {product.name}
            </Link>
          </h3>
          <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {product.category}
          </p>
        </div>
        <p className="shrink-0 text-sm font-semibold">{formatPrice(product.price)}</p>
      </div>
    </article>
  );
}

export function GarmentArtwork({ product }: { product: Product }) {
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

  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden bg-surface" aria-hidden="true">
      <span className="absolute left-4 top-4 rounded-full border border-border bg-background/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        {product.category}
      </span>
      <svg viewBox="0 0 432 432" className="h-[74%] w-[74%] text-foreground/10" fill="currentColor">
        <g stroke="currentColor" strokeWidth="5" strokeLinejoin="round">
          {garment}
        </g>
      </svg>
    </div>
  );
}
