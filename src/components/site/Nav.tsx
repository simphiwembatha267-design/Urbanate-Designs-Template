import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Heart, Menu, Moon, Search, ShoppingBag, Sun, User, X } from "lucide-react";
import { Wordmark } from "./Logo";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { products } from "@/data/products";

const links = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/shop", label: "New Arrivals", search: { sort: "newest" } },
  { to: "/collections", label: "Collections" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/admin", label: "Admin" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const { count, setCartOpen, wishlist, theme, toggleTheme, catalog } = useStore();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [path]);

  const activeCatalog = catalog?.length ? catalog : products;
  const results = q.trim()
    ? activeCatalog.filter((p) => (p.name + p.category).toLowerCase().includes(q.toLowerCase())).slice(0, 5)
    : [];

  return (
    <header className="glass-panel fixed inset-x-0 top-0 z-50 border-b border-border text-foreground">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-4 px-5 sm:h-20 md:px-10">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setOpen(true)}
          className="-ml-1 grid h-11 w-11 shrink-0 place-items-center lg:hidden"
        >
          <Menu className="h-5 w-5" strokeWidth={1.5} />
        </button>

        <Link to="/" className="shrink-0" aria-label="Urbanate Designs home">
          <Wordmark />
        </Link>

        <nav className="ml-10 hidden items-center gap-8 lg:flex">
          {links.map((l) => (
            <Link
              key={l.label}
              to={l.to}
              search={l.search as never}
              className="link-underline text-[11px] font-medium uppercase tracking-[0.2em] opacity-80 transition-opacity hover:opacity-100"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            aria-label="Search products"
            onClick={() => setSearchOpen((v) => !v)}
            className="grid h-11 w-11 place-items-center transition-transform hover:scale-105"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label="Toggle dark mode"
            onClick={toggleTheme}
            className="hidden h-11 w-11 place-items-center transition-transform hover:scale-105 sm:grid"
          >
            {theme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.5} />
            ) : (
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.5} />
            )}
          </button>
          <Link
            to="/wishlist"
            aria-label={`Wishlist, ${wishlist.length} items`}
            className="relative hidden h-11 w-11 place-items-center transition-transform hover:scale-105 sm:grid"
          >
            <Heart className="h-[18px] w-[18px]" strokeWidth={1.5} />
            {wishlist.length > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-foreground ring-2 ring-background" />
            )}
          </Link>
          <Link
            to="/account"
            aria-label="Account"
            className="hidden h-11 w-11 place-items-center transition-transform hover:scale-105 sm:grid"
          >
            <User className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </Link>

          {/* Prominent Cart Button & Badge */}
          <button
            type="button"
            aria-label={`Open cart, ${count} items`}
            onClick={() => setCartOpen(true)}
            className="relative grid h-11 w-11 place-items-center rounded-full transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1.5 text-[11px] font-black tracking-tight text-background shadow-md ring-2 ring-background">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-border bg-background text-foreground">
          <div className="mx-auto max-w-[1600px] px-5 py-6 md:px-10">
            <div className="relative">
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search blank garments, categories, weights..."
                className="h-12 w-full rounded-full border border-border bg-surface px-5 pr-12 text-sm outline-none focus:border-foreground"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="absolute right-2 top-2 grid h-8 w-8 place-items-center text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {results.length > 0 && (
              <div className="mt-4 divide-y divide-border rounded-2xl border border-border bg-surface">
                {results.map((p) => (
                  <Link
                    key={p.id}
                    to="/product/$slug"
                    params={{ slug: p.slug }}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between p-4 transition-colors hover:bg-muted/40"
                  >
                    <div>
                      <p className="text-sm font-semibold">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.category}</p>
                    </div>
                    <span className="text-xs font-semibold">R {p.price}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 bg-background lg:hidden">
          <div className="flex h-16 items-center justify-between px-5">
            <Wordmark />
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="grid h-11 w-11 place-items-center"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex flex-col gap-6 px-8 py-10">
            {links.map((l) => (
              <Link
                key={l.label}
                to={l.to}
                search={l.search as never}
                onClick={() => setOpen(false)}
                className="font-display text-2xl font-bold uppercase tracking-wider"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}




