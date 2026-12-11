import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice, type Product } from "@/data/products";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type ApparelKind = "hoodie" | "vest" | "tee" | "polo" | "headwear" | "socks" | "apparel";

function detectApparelKind(category: string, name: string): ApparelKind {
  const text = `${category} ${name}`.toLowerCase();
  if (text.includes("vest") || text.includes("tank") || text.includes("sleeveless")) return "vest";
  if (text.includes("hoodie") || text.includes("tracksuit") || text.includes("jacket") || text.includes("sweater") || text.includes("fleece")) return "hoodie";
  if (text.includes("polo")) return "polo";
  if (text.includes("hat") || text.includes("cap") || text.includes("headwear") || text.includes("beanie") || text.includes("bucket")) return "headwear";
  if (text.includes("sock")) return "socks";
  if (text.includes("tee") || text.includes("t-shirt") || text.includes("shirt") || text.includes("jersey") || text.includes("top")) return "tee";
  return "apparel";
}

function ApparelSilhouette({ kind, label }: { kind: ApparelKind; label: string }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-muted/25 via-muted/15 to-surface p-6 text-center select-none">
      {/* Subtle brand grid watermark */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:16px_16px]" />

      <div className="relative z-10 flex flex-col items-center justify-center transition-transform duration-700 [transition-timing-function:var(--ease-lux)] group-hover:scale-105">
        {kind === "vest" && (
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-16 w-16 text-muted-foreground/60 transition-colors group-hover:text-primary">
            <path d="M22 14h6c0 4 1.5 6 4 6s4-2 4-6h6c3 11-2 16-2 19v17H24V33c0-3-5-8-2-19z" />
            <path d="M24 50h16" />
            <path d="M22 14c0 6 3 9 3 13" strokeDasharray="2 2" />
            <path d="M42 14c0 6-3 9-3 13" strokeDasharray="2 2" />
          </svg>
        )}

        {kind === "hoodie" && (
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-16 w-16 text-muted-foreground/60 transition-colors group-hover:text-primary">
            <path d="M25 17c0-5 3.1-9 7-9s7 4 7 9" />
            <path d="M19 19h26l8 12-8 5-4-7v21H23V29l-4 7-8-5 8-12z" />
            <path d="M26 38h12v10H26z" />
            <path d="M29 19v6m6-6v6" />
          </svg>
        )}

        {kind === "tee" && (
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-16 w-16 text-muted-foreground/60 transition-colors group-hover:text-primary">
            <path d="M20 15h24l7 9-8 6-3-4v24H24V26l-3 4-8-6 7-9z" />
            <path d="M26 15c0 3.3 2.7 6 6 6s6-2.7 6-6" />
            <path d="M24 50h16" />
          </svg>
        )}

        {kind === "polo" && (
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-16 w-16 text-muted-foreground/60 transition-colors group-hover:text-primary">
            <path d="M20 15h24l7 9-8 6-3-4v24H24V26l-3 4-8-6 7-9z" />
            <path d="M23 15l9 7 9-7" />
            <path d="M32 22v8" />
            <circle cx="32" cy="24.5" r="0.8" fill="currentColor" />
            <circle cx="32" cy="27.5" r="0.8" fill="currentColor" />
          </svg>
        )}

        {kind === "headwear" && (
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-16 w-16 text-muted-foreground/60 transition-colors group-hover:text-primary">
            <path d="M20 38c0-11 4-18 12-18s12 7 12 18" />
            <path d="M14 42c5-3 12-4 18-4s13 1 18 4l2 4H12l2-4z" />
            <path d="M20 38h24" />
          </svg>
        )}

        {kind === "socks" && (
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-16 w-16 text-muted-foreground/60 transition-colors group-hover:text-primary">
            <path d="M24 16h8v18l6 6v8h-9l-5-5V16z" />
            <path d="M24 20h8m-8 4h8" />
          </svg>
        )}

        {kind === "apparel" && (
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-16 w-16 text-muted-foreground/60 transition-colors group-hover:text-primary">
            <path d="M32 14a4 4 0 0 0-4 4c0 2 2 3 4 3 2 0 4 1 4 3 0 2-2 4-4 4" />
            <path d="M16 34l16-6 16 6v16H16V34z" />
            <path d="M32 28v22" />
          </svg>
        )}

        <span className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {label}
        </span>
      </div>

      <div className="absolute bottom-3 left-0 right-0 text-center">
        <span className="text-[8px] font-bold uppercase tracking-[0.3em] text-muted-foreground/35">
          ILoveMyBlunts Atelier
        </span>
      </div>
    </div>
  );
}

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { add, wishlist, toggleWishlist } = useStore();
  const liked = wishlist.includes(product.id);
  const soldOut = product.stock === 0;
  const firstImage = product.images?.[0] || "";
  const secondImage = product.images?.[1] || firstImage;
  const quickSize = product.sizes[1] ?? product.sizes[0];
  const apparelKind = detectApparelKind(product.category, product.name);

  return (
    <article className="group relative">
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        className="block overflow-hidden rounded-xl bg-surface"
      >
        <div className="relative aspect-[4/5] bg-muted/20">
          {firstImage ? (
            <>
              <img
                src={firstImage}
                alt={product.name}
                width={1024}
                height={1536}
                loading={priority ? "eager" : "lazy"}
                className="absolute inset-0 h-full w-full object-cover transition-[transform,opacity] duration-700 [transition-timing-function:var(--ease-lux)] group-hover:scale-[1.04] group-hover:opacity-0"
              />
              {secondImage && secondImage !== firstImage && (
                <img
                  src={secondImage}
                  alt=""
                  aria-hidden="true"
                  width={1024}
                  height={1536}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full scale-[1.02] object-cover opacity-0 transition-[transform,opacity] duration-700 [transition-timing-function:var(--ease-lux)] group-hover:scale-100 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <ApparelSilhouette kind={apparelKind} label={product.category} />
          )}

          {(product.badge || soldOut) && (
            <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] backdrop-blur">
              {soldOut ? "Sold out" : product.badge}
            </span>
          )}
        </div>
      </Link>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={liked ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        onClick={() => toggleWishlist(product.id)}
        className="absolute right-3 top-3 bg-background/90 opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      >
        <Heart className={cn("h-4 w-4", liked && "fill-current")} strokeWidth={1.5} />
      </Button>

      {!soldOut && quickSize && (
        <Button
          type="button"
          size="sm"
          onClick={() => add(product, quickSize, 1)}
          className="absolute bottom-[88px] left-1/2 hidden -translate-x-1/2 translate-y-2 opacity-0 transition-[transform,opacity] group-hover:translate-y-0 group-hover:opacity-100 sm:inline-flex"
        >
          Quick add
        </Button>
      )}

      <div className="flex items-start justify-between gap-3 px-1 py-4">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">
            <Link to="/product/$slug" params={{ slug: product.slug }}>
              {product.name}
            </Link>
          </h3>
          <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {product.category}
          </p>
        </div>
        <p className="shrink-0 text-sm font-semibold">{formatPrice(product.price)}</p>
      </div>
    </article>
  );
}


