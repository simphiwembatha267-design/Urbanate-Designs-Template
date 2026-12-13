import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Heart, Menu, Moon, Search, ShoppingBag, Sun, User, X } from "lucide-react";
import { Wordmark } from "./Logo";
import { useStore } from "@/lib/store";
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
    ? activeCatalog
        .filter((p) => (p.name + p.category).toLowerCase().includes(q.toLowerCase()))
        .slice(0, 5)
    : [];

  return (
    <header className="glass-panel fixed inset-x-0 top-0 z-50 border-b border-border text-foreground">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-3 sm:h-20 sm:px-6 md:px-10">
        {/* Left: Mobile hamburger & Logo */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-4">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors hover:bg-muted/60 lg:hidden"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>

          <Link to="/" className="flex min-w-0 shrink items-center" aria-label="Urbanate Designs home">
            <Wordmark />
          </Link>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden items-center gap-8 lg:flex">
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

        {/* Right Actions: Search, Theme, Wishlist, Account, and Prominent Cart Pill */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-label="Search products"
            onClick={() => setSearchOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-full transition-transform hover:scale-105 sm:h-10 sm:w-10"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            aria-label="Toggle dark mode"
            onClick={toggleTheme}
            className="hidden h-10 w-10 place-items-center rounded-full transition-transform hover:scale-105 sm:grid"
          >
            {theme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.75} />
            ) : (
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.75} />
            )}
          </button>

          <Link
            to="/wishlist"
            aria-label={`Wishlist, ${wishlist.length} items`}
            className="relative hidden h-10 w-10 place-items-center rounded-full transition-transform hover:scale-105 sm:grid"
          >
            <Heart className="h-[18px] w-[18px]" strokeWidth={1.75} />
            {wishlist.length > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-foreground ring-2 ring-background" />
            )}
          </Link>

          <Link
            to="/account"
            aria-label="Account"
            className="hidden h-10 w-10 place-items-center rounded-full transition-transform hover:scale-105 sm:grid"
          >
            <User className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </Link>

          {/* Prominent High-Visibility Cart Pill Button */}
          <button
            type="button"
            aria-label={`Open cart, ${count} items`}
            onClick={() => setCartOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-foreground px-3 text-background shadow-sm transition-all hover:opacity-90 active:scale-95 sm:h-10 sm:px-3.5"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={2.2} />
            <span className="text-[11px] font-black uppercase tracking-wider sm:text-xs">
              Cart
            </span>
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-background px-1 text-[10px] font-black leading-none text-foreground">
              {count > 99 ? "99+" : count}
            </span>
          </button>
        </div>
      </div>

      {/* Search drawer */}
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
          <div className="flex flex-col gap-6 px-6 py-6">
            {/* Quick Cart Button inside Mobile Menu */}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setCartOpen(true);
              }}
              className="flex items-center justify-between rounded-2xl bg-foreground px-5 py-3.5 text-background shadow transition-transform active:scale-98"
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="h-5 w-5" strokeWidth={2} />
                <span className="font-display text-base font-bold uppercase tracking-wider">
                  View Cart
                </span>
              </div>
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-background px-2 text-xs font-black text-foreground">
                {count}
              </span>
            </button>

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





