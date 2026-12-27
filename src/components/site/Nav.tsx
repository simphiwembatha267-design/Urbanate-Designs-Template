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
  const [scrolled, setScrolled] = useState(false);
  const [q, setQ] = useState("");
  const { count, setCartOpen, wishlist, theme, toggleTheme, catalog } = useStore();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [path]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const activeCatalog = catalog?.length ? catalog : products;
  const results = q.trim()
    ? activeCatalog
        .filter((p) => (p.name + p.category).toLowerCase().includes(q.toLowerCase()))
        .slice(0, 5)
    : [];

  const solidHeader = scrolled || searchOpen;

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 text-foreground transition-colors duration-200 ${
          solidHeader
            ? "border-b border-border bg-background/95 backdrop-blur-md"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        {/* Main Centered Logo Bar */}
        <div className="mx-auto grid h-20 max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center px-3 sm:h-24 sm:px-6 md:px-10">
          {/* Left: Menu button (and dark mode toggle on larger screens) */}
          <div className="flex items-center justify-start gap-2">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors hover:bg-muted/60"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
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
          </div>

          {/* Center: Larger Urbanate Designs Logo */}
          <Link
            to="/"
            className="flex items-center justify-center px-2"
            aria-label="Urbanate Designs home"
          >
            <Wordmark />
          </Link>

          {/* Right: Search & Bag Icons (plus Wishlist / Account on larger screens) */}
          <div className="flex items-center justify-end gap-1 sm:gap-2">
            <button
              type="button"
              aria-label="Search products"
              onClick={() => setSearchOpen((v) => !v)}
              className="grid h-10 w-10 place-items-center rounded-full transition-transform hover:scale-105"
            >
              <Search className="h-[19px] w-[19px]" strokeWidth={1.75} />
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

            {/* Clean Bag Button with High-Visibility Count Badge */}
            <button
              type="button"
              aria-label={`Open cart, ${count} items`}
              onClick={() => setCartOpen(true)}
              className="relative grid h-10 w-10 place-items-center rounded-full transition-transform hover:scale-105 active:scale-95"
            >
              <ShoppingBag className="h-[20px] w-[20px]" strokeWidth={1.8} />
              <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-black leading-none text-background ring-2 ring-background">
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
                  aria-label="Close search"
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
      </header>

      {/* Full-screen menu drawer (kept outside header so it always covers the whole page) */}
      {open && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-background text-foreground">
          <div className="flex h-20 shrink-0 items-center justify-between border-b border-border px-5 sm:h-24 md:px-10">
            <Wordmark className="h-9 sm:h-10" />
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-muted/60"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-5 overflow-y-auto px-6 py-8">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setCartOpen(true);
              }}
              className="flex items-center justify-between rounded-2xl bg-foreground px-5 py-3.5 text-background shadow transition-transform active:scale-[0.98]"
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
                className="font-display text-2xl font-bold uppercase tracking-wider transition-opacity hover:opacity-70"
              >
                {l.label}
              </Link>
            ))}

            <button
              type="button"
              onClick={toggleTheme}
              className="mt-2 flex items-center gap-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground sm:hidden"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-4 w-4" /> Light mode
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" /> Dark mode
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}







