import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getLiveProducts, products, type Product } from "@/data/products";
import { fetchCloudProducts, fetchCloudCategories } from "@/lib/supabase-db";

export type CartLine = {
  id: string;
  slug: string;
  size: string;
  color?: string;
  qty: number;
};

type StoreValue = {
  catalog: Product[];
  refreshCatalog: () => void;
  lines: CartLine[];
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  clearCart: () => void;
  add: (product: Product, size: string, qty?: number, color?: string) => void;
  remove: (id: string, size: string, color?: string) => void;
  setQty: (id: string, size: string, qty: number, color?: string) => void;
  count: number;
  subtotal: number;
  wishlist: string[];
  toggleWishlist: (id: string) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

const read = <T,>(key: string, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Product[]>(() => getLiveProducts());
  const [lines, setLines] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const clearCart = useCallback(() => setLines([]), []);

  const refreshCatalog = useCallback(() => {
    setCatalog(getLiveProducts());
  }, []);

  useEffect(() => {
    refreshCatalog();
    setLines(read<CartLine[]>("ao_cart", []));
    setWishlist(read<string[]>("ao_wishlist", []));
    const t = read<"light" | "dark">("ao_theme", "light");
    setTheme(t);
    document.documentElement.classList.toggle("dark", t === "dark");

    // Fetch live products from cloud database for any device / visitor
    fetchCloudProducts().then((cloudProducts) => {
      if (Array.isArray(cloudProducts) && cloudProducts.length > 0) {
        setCatalog(cloudProducts);
        try {
          window.localStorage.setItem("urbanate_custom_products", JSON.stringify(cloudProducts));
        } catch {
          // ignore
        }
      }
    });

    // Fetch live categories from cloud database
    fetchCloudCategories().then((cloudCats) => {
      if (Array.isArray(cloudCats) && cloudCats.length > 0) {
        try {
          const current = JSON.parse(window.localStorage.getItem("urbanate_custom_categories") || "[]");
          const merged = Array.from(new Set([...current, ...cloudCats]));
          window.localStorage.setItem("urbanate_custom_categories", JSON.stringify(merged));
          window.dispatchEvent(new Event("urbanate_custom_products_updated"));
        } catch {
          // ignore
        }
      }
    });

    // Listen to admin updates in current and other tabs
    const handleUpdate = () => refreshCatalog();
    window.addEventListener("storage", handleUpdate);
    window.addEventListener("urbanate_custom_products_updated", handleUpdate);

    return () => {
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("urbanate_custom_products_updated", handleUpdate);
    };
  }, [refreshCatalog]);

  useEffect(() => {
    window.localStorage.setItem("ao_cart", JSON.stringify(lines));
  }, [lines]);

  useEffect(() => {
    window.localStorage.setItem("ao_wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  const add = useCallback((product: Product, size: string, qty = 1, color?: string) => {
    const chosenColor = color || "Black";
    setLines((prev) => {
      const idx = prev.findIndex(
        (l) => l.id === product.id && l.size === size && (l.color || "Black") === chosenColor
      );
      if (idx >= 0) {
        const next = [...prev];
        const existing = next[idx];
        if (existing) {
          next[idx] = { ...existing, qty: existing.qty + qty };
        }
        return next;
      }
      return [...prev, { id: product.id, slug: product.slug, size, color: chosenColor, qty }];
    });
    setCartOpen(true);
  }, []);

  const remove = useCallback((id: string, size: string, color?: string) => {
    setLines((prev) =>
      prev.filter(
        (l) => !(l.id === id && l.size === size && (color ? (l.color || "Black") === color : true))
      )
    );
  }, []);

  const setQty = useCallback((id: string, size: string, qty: number, color?: string) => {
    if (qty <= 0) {
      setLines((prev) =>
        prev.filter(
          (l) => !(l.id === id && l.size === size && (color ? (l.color || "Black") === color : true))
        )
      );
      return;
    }
    setLines((prev) =>
      prev.map((l) =>
        l.id === id && l.size === size && (color ? (l.color || "Black") === color : true)
          ? { ...l, qty }
          : l
      )
    );
  }, []);

  const toggleWishlist = useCallback((id: string) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem("ao_theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  const count = useMemo(() => lines.reduce((acc, l) => acc + l.qty, 0), [lines]);

  const subtotal = useMemo(
    () =>
      lines.reduce((acc, line) => {
        const p = catalog.find((x) => x.id === line.id) ?? products.find((x) => x.id === line.id);
        const effectivePrice = p?.onSale && p.salePrice ? p.salePrice : (p?.price ?? 0);
        return acc + effectivePrice * line.qty;
      }, 0),
    [lines, catalog]
  );

  const value = useMemo<StoreValue>(
    () => ({
      catalog,
      refreshCatalog,
      lines,
      cartOpen,
      setCartOpen,
      clearCart,
      add,
      remove,
      setQty,
      count,
      subtotal,
      wishlist,
      toggleWishlist,
      theme,
      toggleTheme,
    }),
    [
      catalog,
      refreshCatalog,
      lines,
      cartOpen,
      clearCart,
      add,
      remove,
      setQty,
      count,
      subtotal,
      wishlist,
      toggleWishlist,
      theme,
      toggleTheme,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}


