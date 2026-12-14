import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  Package,
  ShoppingCart,
  DollarSign,
  Clock,
  Plus,
  Trash2,
  Lock,
  Search,
  Download,
  Printer,
  MessageCircle,
  Truck,
  AlertTriangle,
  Edit2,
  X,
  Layers,
  Settings,
  TrendingUp,
  Upload,
  Image as ImageIcon,
  Copy,
  CheckCircle,
  Tag,
  Percent,
  BadgePercent,
  Flame,
  Check,
  Eye,
} from "lucide-react";
import {
  products as defaultProducts,
  formatPrice,
  categories,
  BRAND_NAME,
  BRAND_ADDRESS,
  WHATSAPP,
  type Product,
  type ColorVariant,
  BLANK_COLOR_PALETTE,
  DEFAULT_BLANK_COLORS,
} from "@/data/products";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Portal — Urbanate Designs" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminDashboard,
});

const ADMIN_PIN = "1234";

export interface BlankGarment extends Product {
  gsm?: string;
  fabric?: string;
  fit?: string;
  bulkPrice?: number;
  tearAwayTag?: boolean;
  printMethods?: string;
  leadTime?: string;
  onSale?: boolean;
  salePrice?: number;
  colorVariants?: ColorVariant[];
  productType?: "blank" | "original";
}

export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder: number;
  active: boolean;
  usageCount: number;
  createdAt: string;
}

export interface FlashSale {
  enabled: boolean;
  title: string;
  discountPercent: number;
  badgeText: string;
}

interface OrderItem {
  name: string;
  size: string;
  color?: string;
  qty: number;
  price: number;
}

interface StoredOrder {
  id: string;
  customer: string;
  email: string;
  phone: string;
  address: string;
  total: number;
  items: OrderItem[];
  status: "Paid" | "Pending" | "In Production" | "Dispatched" | "Delivered";
  courier?: string;
  trackingNumber?: string;
  createdAt: string;
}

const ALL_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

const DEFAULT_COUPONS: Coupon[] = [
  {
    id: "coup-1",
    code: "WELCOME10",
    type: "percent",
    value: 10,
    minOrder: 500,
    active: true,
    usageCount: 14,
    createdAt: "2026-01-10",
  },
  {
    id: "coup-2",
    code: "BULK200",
    type: "fixed",
    value: 200,
    minOrder: 2500,
    active: true,
    usageCount: 6,
    createdAt: "2026-02-01",
  },
  {
    id: "coup-3",
    code: "SAMPLE15",
    type: "percent",
    value: 15,
    minOrder: 800,
    active: false,
    usageCount: 22,
    createdAt: "2026-01-15",
  },
];

const DEFAULT_FLASH_SALE: FlashSale = {
  enabled: false,
  title: "MID-SEASON SPECIAL",
  discountPercent: 15,
  badgeText: "15% OFF",
};

// Client-side photo compression to prevent storage limits
function compressImageFile(file: File, maxDim = 1000, quality = 0.75): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [pinError, setPinError] = useState(false);

  // Top Tabs
  const [activeTab, setActiveTab] = useState<
    "products" | "inventory" | "discounts" | "orders" | "wholesale" | "settings"
  >("products");

  // State Collections
  const [productList, setProductList] = useState<BlankGarment[]>([]);
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [flashSale, setFlashSale] = useState<FlashSale>(DEFAULT_FLASH_SALE);

  // Modals & Sliders
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGarment, setEditingGarment] = useState<BlankGarment | null>(null);
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<StoredOrder | null>(null);

  // Filters & Search
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [typeFilter, setTypeFilter] = useState<"all" | "blank" | "original">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  // Feedback Toast
  const [toastMsg, setToastMsg] = useState("");
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  };

  // Form State for new Coupon
  const [newCoupon, setNewCoupon] = useState<{
    code: string;
    type: "percent" | "fixed";
    value: number;
    minOrder: number;
  }>({
    code: "",
    type: "percent",
    value: 10,
    minOrder: 500,
  });

  // Check Auth on Mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (sessionStorage.getItem("urbanate_admin_auth") === "true") {
        setAuthenticated(true);
      }
    }
  }, []);

  // Hydrate Data on Login
  useEffect(() => {
    if (!authenticated || typeof window === "undefined") return;

    // Load Products
    try {
      const stored = localStorage.getItem("urbanate_custom_products");
      if (stored) {
        setProductList(JSON.parse(stored));
      } else {
        const enriched = defaultProducts.map((p) => ({
          ...p,
          gsm: "240 GSM Heavyweight",
          fabric: "100% Combed Cotton",
          fit: "Boxy / Drop-Shoulder",
          bulkPrice: Math.round(p.price * 0.82),
          tearAwayTag: true,
          printMethods: "Screen Print, DTG, Puff Print, Embroidery",
          productType: (p.productType || "blank") as "blank" | "original",
        }));
        setProductList(enriched);
        localStorage.setItem("urbanate_custom_products", JSON.stringify(enriched));
      }
    } catch {
      setProductList(defaultProducts as BlankGarment[]);
    }

    // Load Orders
    try {
      const storedOrders = localStorage.getItem("urbanate_orders");
      if (storedOrders) setOrders(JSON.parse(storedOrders));
    } catch (e) {
      console.error(e);
    }

    // Load Coupons
    try {
      const storedCoupons = localStorage.getItem("urbanate_coupons");
      if (storedCoupons) setCoupons(JSON.parse(storedCoupons));
      else {
        setCoupons(DEFAULT_COUPONS);
        localStorage.setItem("urbanate_coupons", JSON.stringify(DEFAULT_COUPONS));
      }
    } catch {
      setCoupons(DEFAULT_COUPONS);
    }

    // Load Flash Sale
    try {
      const storedSale = localStorage.getItem("urbanate_flash_sale");
      if (storedSale) setFlashSale(JSON.parse(storedSale));
    } catch {
      setFlashSale(DEFAULT_FLASH_SALE);
    }
  }, [authenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === ADMIN_PIN) {
      setAuthenticated(true);
      sessionStorage.setItem("urbanate_admin_auth", "true");
      setPinError(false);
    } else {
      setPinError(true);
      setPin("");
    }
  };

  const handleLogout = () => {
    setAuthenticated(false);
    sessionStorage.removeItem("urbanate_admin_auth");
  };

  // Sync Products & broadcast live event to storefront
  const persistProducts = (updated: BlankGarment[]) => {
    setProductList(updated);
    try {
      localStorage.setItem("urbanate_custom_products", JSON.stringify(updated));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("urbanate_custom_products_updated"));
      }
    } catch (e) {
      console.error("Storage error:", e);
      showToast("Storage full: delete unused items or upload smaller photos.");
    }
  };

  const persistCoupons = (updated: Coupon[]) => {
    setCoupons(updated);
    try {
      localStorage.setItem("urbanate_coupons", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const persistFlashSale = (updated: FlashSale) => {
    setFlashSale(updated);
    try {
      localStorage.setItem("urbanate_flash_sale", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveGarment = (garment: BlankGarment) => {
    let updated: BlankGarment[];
    const exists = productList.some((p) => p.id === garment.id);
    if (exists) {
      updated = productList.map((p) => (p.id === garment.id ? garment : p));
      showToast(`Updated: ${garment.name}`);
    } else {
      updated = [garment, ...productList];
      showToast(`Added: ${garment.name}`);
    }
    persistProducts(updated);
    setIsModalOpen(false);
    setEditingGarment(null);
  };

  const handleDeleteProduct = (id: string, name: string) => {
    if (confirm(`Remove "${name}" from store catalog?`)) {
      const updated = productList.filter((p) => p.id !== id);
      persistProducts(updated);
      showToast(`Removed: ${name}`);
    }
  };

  const handleDuplicateProduct = (item: BlankGarment) => {
    const dup: BlankGarment = {
      ...item,
      id: `urb-${Date.now()}`,
      slug: `${item.slug}-copy-${Math.floor(100 + Math.random() * 900)}`,
      name: `${item.name} (Copy)`,
      createdAt: Date.now(),
      sold: 0,
      badge: "New",
    };
    persistProducts([dup, ...productList]);
    showToast(`Duplicated: ${dup.name}`);
  };

  const handleAdjustStock = (id: string, delta: number) => {
    const updated = productList.map((p) => {
      if (p.id === id) {
        return { ...p, stock: Math.max(0, (p.stock || 0) + delta) };
      }
      return p;
    });
    persistProducts(updated);
  };

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;
    const item: Coupon = {
      id: `coup-${Date.now()}`,
      code: newCoupon.code.trim().toUpperCase(),
      type: newCoupon.type,
      value: Number(newCoupon.value),
      minOrder: Number(newCoupon.minOrder),
      active: true,
      usageCount: 0,
      createdAt: new Date().toISOString().split("T")[0] || "",
    };
    persistCoupons([item, ...coupons]);
    setShowAddCouponModal(false);
    setNewCoupon({ code: "", type: "percent", value: 10, minOrder: 500 });
    showToast(`Created coupon: ${item.code}`);
  };

  const handleDeleteCoupon = (id: string) => {
    persistCoupons(coupons.filter((c) => c.id !== id));
  };

  const handleToggleCoupon = (id: string) => {
    persistCoupons(coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));
  };

  const handleUpdateOrderStatus = (orderId: string, status: StoredOrder["status"]) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, status } : o));
    setOrders(updated);
    try {
      localStorage.setItem("urbanate_orders", JSON.stringify(updated));
      showToast(`Order status updated to: ${status}`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendWhatsApp = (order: StoredOrder) => {
    const text = encodeURIComponent(
      `Hi ${order.customer}, this is Urbanate Designs regarding your Order #${order.id}. ` +
        `Status: ${order.status}. Total: ${formatPrice(order.total)}. ` +
        `Thank you for supporting our apparel workshop!`
    );
    window.open(`https://wa.me/${order.phone.replace(/[^0-9]/g, "")}?text=${text}`, "_blank");
  };

  // Metrics
  const totalSales = useMemo(() => orders.reduce((acc, o) => acc + o.total, 0), [orders]);
  const inProductionCount = useMemo(
    () => orders.filter((o) => o.status === "In Production" || o.status === "Pending").length,
    [orders]
  );
  const lowStockCount = useMemo(() => productList.filter((p) => (p.stock || 0) <= 15).length, [productList]);

  // Filtered Products
  const visibleProducts = useMemo(() => {
    return productList.filter((p) => {
      const matchCat = categoryFilter === "All" || p.category === categoryFilter;
      const matchType =
        typeFilter === "all" ||
        (typeFilter === "blank" && p.productType !== "original") ||
        (typeFilter === "original" && p.productType === "original");
      const matchSearch =
        searchQuery === "" ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchType && matchSearch;
    });
  }, [productList, categoryFilter, typeFilter, searchQuery]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus = orderStatusFilter === "all" || o.status.toLowerCase() === orderStatusFilter.toLowerCase();
      const matchesSearch =
        orderSearch === "" ||
        o.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.customer.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.phone.includes(orderSearch);
      return matchesStatus && matchesSearch;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  // PIN LOCK SCREEN
  if (!authenticated) {
    return (
      <div className="flex min-h-[85vh] items-center justify-center px-4 pt-20">
        <div className="w-full max-w-sm rounded-3xl border border-border bg-surface p-8 shadow-2xl backdrop-blur">
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-foreground text-background shadow-lg">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="font-display mt-5 text-xl font-black uppercase tracking-tight text-foreground">
              Urbanate Admin
            </h1>
            <p className="mt-1.5 text-xs font-medium text-muted-foreground">
              Apparel Stock & Management Portal
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-8 space-y-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Enter 4-Digit Security PIN
              </label>
              <input
                type="password"
                maxLength={8}
                autoFocus
                placeholder="• • • •"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-border bg-background py-3.5 text-center font-mono text-2xl font-black tracking-widest text-foreground outline-none transition-all focus:border-foreground focus:ring-1 focus:ring-foreground"
              />
              {pinError && (
                <p className="mt-2 text-center text-xs font-semibold text-red-500">
                  Incorrect PIN. Please try again.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-foreground py-3.5 text-xs font-bold uppercase tracking-widest text-background shadow-md transition-all hover:opacity-90 active:scale-[0.99]"
            >
              Sign In
            </button>

            <p className="text-center text-[10px] text-muted-foreground">Default PIN: 1234</p>
          </form>
        </div>
      </div>
    );
  }

  // MAIN AUTHENTICATED DASHBOARD
  return (
    <div className="min-h-screen px-4 pb-28 pt-24 sm:px-6 sm:pt-28 md:px-10">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-foreground px-5 py-3 text-xs font-bold uppercase tracking-wider text-background shadow-2xl animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle className="h-4 w-4 text-green-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-green-500 ring-4 ring-green-500/20 animate-pulse" />
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              Management Portal
            </p>
          </div>
          <h1 className="font-display mt-1 text-2xl font-black uppercase tracking-tight text-foreground sm:text-3xl">
            {BRAND_NAME}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              setEditingGarment(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-background shadow-md hover:opacity-90"
          >
            <Plus className="h-4 w-4" /> Add Item
          </button>

          <Link
            to="/"
            target="_blank"
            className="flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <Eye className="h-3.5 w-3.5" /> View Store
          </Link>

          <button
            onClick={handleLogout}
            className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Lock
          </button>
        </div>
      </header>

      {/* KPI Cards */}
      <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <p className="text-[10px] font-bold uppercase tracking-wider">Total Sales</p>
            <DollarSign className="h-4 w-4" />
          </div>
          <p className="font-mono mt-2 text-xl font-bold sm:text-2xl">{formatPrice(totalSales)}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{orders.length} orders tracked</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <p className="text-[10px] font-bold uppercase tracking-wider">Awaiting Production</p>
            <Clock className="h-4 w-4" />
          </div>
          <p className="font-mono mt-2 text-xl font-bold sm:text-2xl">{inProductionCount}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Pending fulfillment</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <p className="text-[10px] font-bold uppercase tracking-wider">Active Styles</p>
            <Layers className="h-4 w-4" />
          </div>
          <p className="font-mono mt-2 text-xl font-bold sm:text-2xl">{productList.length}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">In live catalog</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <p className="text-[10px] font-bold uppercase tracking-wider">Low Stock Warning</p>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="font-mono mt-2 text-xl font-bold text-amber-500 sm:text-2xl">{lowStockCount}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Under 15 units left</p>
        </div>
      </section>

      {/* Navigation Tabs */}
      <nav className="mt-8 flex gap-2 overflow-x-auto border-b border-border pb-3 text-xs font-bold uppercase tracking-wider">
        <button
          onClick={() => setActiveTab("products")}
          className={cn(
            "rounded-xl px-4 py-2 transition-colors",
            activeTab === "products" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          Catalog & Photos
        </button>
        <button
          onClick={() => setActiveTab("inventory")}
          className={cn(
            "rounded-xl px-4 py-2 transition-colors",
            activeTab === "inventory" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          Stock Matrix
        </button>
        <button
          onClick={() => setActiveTab("discounts")}
          className={cn(
            "rounded-xl px-4 py-2 transition-colors",
            activeTab === "discounts" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          Discounts & Sales
        </button>
        <button
          onClick={() => setActiveTab("orders")}
          className={cn(
            "rounded-xl px-4 py-2 transition-colors",
            activeTab === "orders" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          Orders ({orders.length})
        </button>
        <button
          onClick={() => setActiveTab("wholesale")}
          className={cn(
            "rounded-xl px-4 py-2 transition-colors",
            activeTab === "wholesale" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          Volume Tiers
        </button>
        <button
          onClick={() => setActiveTab("settings")}
          className={cn(
            "rounded-xl px-4 py-2 transition-colors",
            activeTab === "settings" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          Workshop Info
        </button>
      </nav>

      {/* TAB 1: CATALOG & PHOTOS */}
      {activeTab === "products" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search style or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-4 text-xs font-medium outline-none"
              />
            </div>

            {/* Type & Category Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-border bg-surface p-1 text-[11px] font-bold uppercase tracking-wider">
                <button
                  onClick={() => setTypeFilter("all")}
                  className={cn("rounded-lg px-2.5 py-1", typeFilter === "all" && "bg-foreground text-background")}
                >
                  All
                </button>
                <button
                  onClick={() => setTypeFilter("blank")}
                  className={cn("rounded-lg px-2.5 py-1", typeFilter === "blank" && "bg-foreground text-background")}
                >
                  Blanks
                </button>
                <button
                  onClick={() => setTypeFilter("original")}
                  className={cn("rounded-lg px-2.5 py-1", typeFilter === "original" && "bg-foreground text-background")}
                >
                  Originals
                </button>
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium outline-none"
              >
                <option value="All">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Product Cards Table */}
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Garment / Photo</th>
                  <th className="px-4 py-3">Collection</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Sample Price</th>
                  <th className="px-4 py-3">Bulk Price</th>
                  <th className="px-4 py-3">Stock Units</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleProducts.map((p) => {
                  const coverPhoto = p.colorVariants?.find((c) => c.image)?.image || p.images[0];
                  return (
                    <tr key={p.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border bg-background grid place-items-center">
                            {coverPhoto ? (
                              <img src={coverPhoto} alt={p.name} className="h-full w-full object-cover" />
                            ) : (
                              <ImageIcon className="h-5 w-5 text-muted-foreground/40" />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-foreground">{p.name}</p>
                            <p className="text-[10px] text-muted-foreground">{p.colorVariants?.length || 0} colorways</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                            p.productType === "original"
                              ? "bg-primary/20 text-primary border border-primary/30"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {p.productType === "original" ? "Original" : "Blank"}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-muted-foreground">{p.category}</td>
                      <td className="px-4 py-3 font-mono font-bold text-foreground">{formatPrice(p.price)}</td>
                      <td className="px-4 py-3 font-mono text-muted-foreground">
                        {p.bulkPrice ? formatPrice(p.bulkPrice) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleAdjustStock(p.id, -5)}
                            className="h-6 w-6 rounded-md border border-border bg-background font-mono text-xs hover:bg-muted"
                          >
                            -
                          </button>
                          <span
                            className={cn(
                              "font-mono font-bold",
                              (p.stock || 0) <= 15 ? "text-amber-500" : "text-foreground"
                            )}
                          >
                            {p.stock}
                          </span>
                          <button
                            onClick={() => handleAdjustStock(p.id, +5)}
                            className="h-6 w-6 rounded-md border border-border bg-background font-mono text-xs hover:bg-muted"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleDuplicateProduct(p)}
                            title="Duplicate"
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingGarment(p);
                              setIsModalOpen(true);
                            }}
                            title="Edit Style"
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            title="Delete"
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY MATRIX */}
      {activeTab === "inventory" && (
        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {productList.map((p) => (
              <div key={p.id} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {p.category}
                    </span>
                    <h3 className="font-bold text-foreground">{p.name}</h3>
                  </div>
                  <span
                    className={cn(
                      "rounded-lg px-2.5 py-1 font-mono text-xs font-bold",
                      (p.stock || 0) <= 15 ? "bg-amber-500/20 text-amber-500" : "bg-muted text-foreground"
                    )}
                  >
                    {p.stock} in stock
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-[11px] text-muted-foreground">Quick restock:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleAdjustStock(p.id, -10)}
                      className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-mono font-bold hover:bg-muted"
                    >
                      -10
                    </button>
                    <button
                      onClick={() => handleAdjustStock(p.id, +10)}
                      className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-mono font-bold hover:bg-muted"
                    >
                      +10
                    </button>
                    <button
                      onClick={() => handleAdjustStock(p.id, +50)}
                      className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-mono font-bold hover:bg-muted"
                    >
                      +50
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: DISCOUNTS & PROMOTIONS */}
      {activeTab === "discounts" && (
        <div className="mt-6 space-y-6 max-w-3xl">
          {/* Flash Sale Banner */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-red-500" />
                <div>
                  <h3 className="font-bold text-foreground">Storewide Promotion Banner</h3>
                  <p className="text-xs text-muted-foreground">Show a discount badge across the storefront</p>
                </div>
              </div>
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={flashSale.enabled}
                  onChange={(e) => persistFlashSale({ ...flashSale, enabled: e.target.checked })}
                  className="peer sr-only"
                />
                <div className="h-6 w-11 rounded-full bg-muted peer-checked:bg-foreground transition-colors after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-background after:transition-all peer-checked:after:translate-x-full" />
              </label>
            </div>

            {flashSale.enabled && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 pt-3 border-t border-border">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Banner Title
                  </label>
                  <input
                    type="text"
                    value={flashSale.title}
                    onChange={(e) => persistFlashSale({ ...flashSale, title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Discount Percentage (%)
                  </label>
                  <input
                    type="number"
                    value={flashSale.discountPercent}
                    onChange={(e) => persistFlashSale({ ...flashSale, discountPercent: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 text-xs outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Coupon Codes */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="font-bold text-foreground">Discount Coupons</h3>
                <p className="text-xs text-muted-foreground">Codes applied at checkout</p>
              </div>
              <button
                onClick={() => setShowAddCouponModal(true)}
                className="flex items-center gap-1.5 rounded-xl bg-foreground px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-background"
              >
                <Plus className="h-3.5 w-3.5" /> Create Coupon
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-background p-3 text-xs"
                >
                  <div>
                    <p className="font-mono font-bold tracking-wider text-foreground">{c.code}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {c.type === "percent" ? `${c.value}% off` : `R${c.value} off`} • Min order {formatPrice(c.minOrder)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleToggleCoupon(c.id)}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider",
                        c.active ? "bg-green-500/20 text-green-500" : "bg-muted text-muted-foreground"
                      )}
                    >
                      {c.active ? "Active" : "Paused"}
                    </button>
                    <button
                      onClick={() => handleDeleteCoupon(c.id)}
                      className="text-muted-foreground hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ORDERS & FULFILLMENT */}
      {activeTab === "orders" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by Order ID or Customer..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-4 text-xs outline-none"
              />
            </div>

            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-medium outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="In Production">In Production</option>
              <option value="Dispatched">Dispatched</option>
              <option value="Delivered">Delivered</option>
            </select>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground text-xs">
              No orders matching this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((o) => (
                <div key={o.id} className="rounded-2xl border border-border bg-surface p-4 shadow-sm text-xs">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3">
                    <div>
                      <span className="font-mono font-bold text-foreground">Order #{o.id}</span>
                      <span className="ml-2 text-muted-foreground">({o.createdAt})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={o.status}
                        onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value as StoredOrder["status"])}
                        className="rounded-lg border border-border bg-background px-2.5 py-1 font-bold text-[11px] outline-none"
                      >
                        <option value="Paid">Paid</option>
                        <option value="In Production">In Production</option>
                        <option value="Dispatched">Dispatched</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                      <button
                        onClick={() => handleSendWhatsApp(o)}
                        className="flex items-center gap-1 rounded-lg bg-green-500/20 px-2.5 py-1 text-[11px] font-bold text-green-500"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 text-muted-foreground">
                    <div>
                      <p className="font-bold text-foreground">{o.customer}</p>
                      <p>{o.phone} • {o.email}</p>
                      <p>{o.address}</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-muted-foreground">{o.items.length} garments ordered</p>
                      <p className="font-mono text-base font-bold text-foreground">{formatPrice(o.total)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: WHOLESALE TIERS */}
      {activeTab === "wholesale" && (
        <div className="mt-6 max-w-2xl rounded-2xl border border-border bg-surface p-5 text-xs shadow-sm space-y-4">
          <h3 className="font-bold text-foreground">Volume Discount Schedule</h3>
          <p className="text-muted-foreground">Automatic tier discounts applied on bulk blanks checkout</p>
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between rounded-xl border border-border bg-background p-3">
              <span className="font-bold">1 – 9 Units (Sample Rate)</span>
              <span className="font-mono text-muted-foreground">Standard Price (0% off)</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border bg-background p-3">
              <span className="font-bold">10 – 49 Units (Brand Pack)</span>
              <span className="font-mono font-bold text-green-500">10% Automatic Discount</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border bg-background p-3">
              <span className="font-bold">50+ Units (Bulk Run)</span>
              <span className="font-mono font-bold text-green-500">20% Bulk Tier Discount</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SETTINGS */}
      {activeTab === "settings" && (
        <div className="mt-6 max-w-xl rounded-2xl border border-border bg-surface p-5 text-xs shadow-sm space-y-4">
          <h3 className="font-bold text-foreground">Workshop & Brand Details</h3>
          <div className="space-y-2">
            <div className="border-b border-border pb-2">
              <p className="text-[10px] uppercase text-muted-foreground">Business Name</p>
              <p className="font-bold text-foreground">{BRAND_NAME}</p>
            </div>
            <div className="border-b border-border pb-2">
              <p className="text-[10px] uppercase text-muted-foreground">Location</p>
              <p className="font-bold text-foreground">{BRAND_ADDRESS}</p>
            </div>
            <div className="border-b border-border pb-2">
              <p className="text-[10px] uppercase text-muted-foreground">WhatsApp Line</p>
              <p className="font-bold text-foreground">{WHATSAPP}</p>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: ADD / EDIT GARMENT (BLANK OR ORIGINAL)                */}
      {/* ============================================================ */}
      {isModalOpen && (
        <GarmentModal
          initialGarment={editingGarment}
          onSave={handleSaveGarment}
          onClose={() => {
            setIsModalOpen(false);
            setEditingGarment(null);
          }}
        />
      )}

      {/* ============================================================ */}
      {/* MODAL: CREATE COUPON                                         */}
      {/* ============================================================ */}
      {showAddCouponModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="font-display text-base font-bold uppercase tracking-tight">Create Coupon Code</h2>
              <button onClick={() => setShowAddCouponModal(false)} className="rounded-lg p-1 text-muted-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddCoupon} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SUMMER20"
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 font-mono font-bold uppercase outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Discount Type</label>
                  <select
                    value={newCoupon.type}
                    onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as "percent" | "fixed" })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 outline-none"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed ZAR (R)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Amount</label>
                  <input
                    type="number"
                    required
                    value={newCoupon.value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 font-bold outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Minimum Order (ZAR)</label>
                <input
                  type="number"
                  required
                  value={newCoupon.minOrder}
                  onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 font-bold outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCouponModal(false)}
                  className="rounded-xl px-4 py-2.5 font-semibold text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-foreground px-5 py-2.5 font-bold uppercase tracking-wider text-background"
                >
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ================================================================
// REUSABLE GARMENT FORM MODAL (ADD & EDIT)
// ================================================================
interface GarmentModalProps {
  initialGarment: BlankGarment | null;
  onClose: () => void;
  onSave: (garment: BlankGarment) => void;
}

function GarmentModal({ initialGarment, onClose, onSave }: GarmentModalProps) {
  const [productType, setProductType] = useState<"blank" | "original">(
    initialGarment?.productType || "blank"
  );
  const [name, setName] = useState(initialGarment?.name || "");
  const [category, setCategory] = useState<(typeof categories)[number]>(
    initialGarment?.category || "T-Shirts"
  );
  const [price, setPrice] = useState(initialGarment?.price ?? 450);
  const [bulkPrice, setBulkPrice] = useState(
    initialGarment?.bulkPrice || (initialGarment?.price ? Math.round(initialGarment.price * 0.85) : 380)
  );
  const [stock, setStock] = useState(initialGarment?.stock ?? 50);
  const [gsm, setGsm] = useState(initialGarment?.gsm || "240 GSM Heavyweight");
  const [fabric, setFabric] = useState(initialGarment?.fabric || "100% Combed Ringspun Cotton");
  const [fit, setFit] = useState(initialGarment?.fit || "Boxy / Drop-Shoulder");
  const [printMethods, setPrintMethods] = useState(
    initialGarment?.printMethods || "Screen Print, DTG, Puff Print, Embroidery"
  );
  const [tearAwayTag, setTearAwayTag] = useState(initialGarment?.tearAwayTag ?? true);
  const [sizes, setSizes] = useState<string[]>(
    initialGarment?.sizes || ["S", "M", "L", "XL", "2XL"]
  );
  const [description, setDescription] = useState(
    initialGarment?.description || "Engineered for brand creators, screen printing, and custom embroidery."
  );

  const [colorVariants, setColorVariants] = useState<ColorVariant[]>(() => {
    if (initialGarment?.colorVariants && initialGarment.colorVariants.length > 0) {
      return initialGarment.colorVariants;
    }
    return DEFAULT_BLANK_COLORS;
  });

  const [onSale, setOnSale] = useState(initialGarment?.onSale || false);
  const [salePrice, setSalePrice] = useState(initialGarment?.salePrice || 390);

  const toggleColorVariant = (paletteColor: ColorVariant) => {
    setColorVariants((prev) => {
      const exists = prev.some((c) => c.name.toLowerCase() === paletteColor.name.toLowerCase());
      if (exists) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c.name.toLowerCase() !== paletteColor.name.toLowerCase());
      }
      return [...prev, paletteColor];
    });
  };

  const handleColorImageFile = async (colorName: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const compressed = await compressImageFile(file);
    setColorVariants((prev) =>
      prev.map((c) => (c.name.toLowerCase() === colorName.toLowerCase() ? { ...c, image: compressed } : c))
    );
  };

  const handleRemoveColorImage = (colorName: string) => {
    setColorVariants((prev) =>
      prev.map((c) => (c.name.toLowerCase() === colorName.toLowerCase() ? { ...c, image: undefined } : c))
    );
  };

  const toggleSize = (size: string) => {
    setSizes((prev) => (prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const allColorImages = colorVariants.map((c) => c.image).filter((img): img is string => !!img);

    const saved: BlankGarment = {
      id: initialGarment?.id || `urb-${Date.now()}`,
      slug: initialGarment?.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      name: name.trim(),
      category,
      price: Number(price),
      bulkPrice: Number(bulkPrice),
      stock: Number(stock),
      images: allColorImages.length > 0 ? allColorImages : initialGarment?.images || [],
      colorVariants,
      sizes: sizes.length > 0 ? sizes : ["S", "M", "L", "XL", "2XL"],
      description: description.trim(),
      gsm: gsm.trim(),
      fabric: fabric.trim(),
      fit: fit.trim(),
      printMethods: printMethods.trim(),
      tearAwayTag,
      createdAt: initialGarment?.createdAt || Date.now(),
      sold: initialGarment?.sold || 0,
      badge: initialGarment?.badge || "New",
      onSale,
      salePrice: onSale ? Number(salePrice) : undefined,
      productType,
    };

    onSave(saved);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-3 sm:p-6 backdrop-blur-sm">
      <div className="my-auto w-full max-w-2xl rounded-3xl border border-border bg-surface shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-6 py-4">
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-tight text-foreground">
              {initialGarment ? `Edit: ${initialGarment.name}` : "Add New Garment Style"}
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Configure collection type, colorways, photos, and specs
            </p>
          </div>
          <button onClick={onClose} className="rounded-xl p-1.5 text-muted-foreground hover:bg-muted">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="garment-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* COLLECTION TYPE SELECTOR */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Collection Category
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setProductType("blank")}
                className={cn(
                  "rounded-2xl border p-3.5 text-left transition-all",
                  productType === "blank"
                    ? "border-foreground bg-foreground text-background shadow-md"
                    : "border-border bg-background text-muted-foreground hover:border-foreground"
                )}
              >
                <p className="font-bold text-xs uppercase tracking-wider">Blank Garment</p>
                <p className="mt-1 text-[10px] opacity-80">Unprinted blanks for brands, printers & bulk orders</p>
              </button>

              <button
                type="button"
                onClick={() => setProductType("original")}
                className={cn(
                  "rounded-2xl border p-3.5 text-left transition-all",
                  productType === "original"
                    ? "border-foreground bg-foreground text-background shadow-md"
                    : "border-border bg-background text-muted-foreground hover:border-foreground"
                )}
              >
                <p className="font-bold text-xs uppercase tracking-wider">Urbanate Original</p>
                <p className="mt-1 text-[10px] opacity-80">In-house branded apparel and exclusive drops</p>
              </button>
            </div>
          </div>

          {/* Title & Category */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Garment Title
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. 240GSM Heavyweight Tee"
                className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-semibold outline-none focus:border-foreground"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as (typeof categories)[number])}
                className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-semibold outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pricing & Stock */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Sample Price (ZAR)
              </label>
              <input
                type="number"
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-mono font-bold outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Bulk Tier (ZAR)
              </label>
              <input
                type="number"
                value={bulkPrice}
                onChange={(e) => setBulkPrice(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-mono font-bold outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Stock Units</label>
              <input
                type="number"
                required
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-mono font-bold outline-none"
              />
            </div>
          </div>

          {/* COLORWAYS & PHOTO UPLOADS */}
          <div className="rounded-2xl border border-border bg-background p-4 space-y-4">
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wider text-foreground">
                Available Colors & Garment Photos
              </h3>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Toggle the colors you carry. Upload a photo per color so shoppers see that exact garment when tapping the swatch.
              </p>
            </div>

            {/* Curated Color Swatch Palette */}
            <div className="flex flex-wrap gap-1.5">
              {BLANK_COLOR_PALETTE.map((pal) => {
                const active = colorVariants.some((c) => c.name.toLowerCase() === pal.name.toLowerCase());
                return (
                  <button
                    key={pal.name}
                    type="button"
                    onClick={() => toggleColorVariant(pal)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all",
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-surface text-muted-foreground hover:border-foreground"
                    )}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-black/20"
                      style={{ backgroundColor: pal.hex }}
                    />
                    <span>{pal.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Per-Color Photo Upload Row */}
            <div className="space-y-2 pt-2 border-t border-border">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Active Colors Photo Manager ({colorVariants.length}):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {colorVariants.map((c) => (
                  <div
                    key={c.name}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface p-2.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-4 w-4 shrink-0 rounded-full border" style={{ backgroundColor: c.hex }} />
                      <span className="font-bold truncate">{c.name}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {c.image ? (
                        <div className="flex items-center gap-1.5">
                          <img src={c.image} alt={c.name} className="h-8 w-8 rounded-lg object-cover border" />
                          <button
                            type="button"
                            onClick={() => handleRemoveColorImage(c.name)}
                            className="text-red-500 hover:opacity-80 p-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer hover:bg-muted">
                          <Upload className="h-3 w-3" /> Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleColorImageFile(c.name, e)}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sizes */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Garment Sizes Carried
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_SIZES.map((s) => {
                const active = sizes.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSize(s)}
                    className={cn(
                      "h-9 min-w-[42px] rounded-xl border font-mono text-xs font-bold uppercase transition-all",
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-muted-foreground hover:border-foreground"
                    )}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Technical Specs */}
          <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-foreground">Manufacturing Specs</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[10px] uppercase text-muted-foreground">Fabric Weight / GSM</label>
                <input
                  type="text"
                  value={gsm}
                  onChange={(e) => setGsm(e.target.value)}
                  placeholder="e.g. 240 GSM Heavyweight"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-muted-foreground">Fabric Composition</label>
                <input
                  type="text"
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  placeholder="e.g. 100% Combed Ringspun Cotton"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-muted-foreground">Silhouette / Fit</label>
                <input
                  type="text"
                  value={fit}
                  onChange={(e) => setFit(e.target.value)}
                  placeholder="e.g. Boxy / Drop-Shoulder"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-muted-foreground">Print Suitability</label>
                <input
                  type="text"
                  value={printMethods}
                  onChange={(e) => setPrintMethods(e.target.value)}
                  placeholder="e.g. Screen Print, DTG, Puff, Embroidery"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 pt-1 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={tearAwayTag}
                onChange={(e) => setTearAwayTag(e.target.checked)}
                className="h-4 w-4 rounded accent-foreground"
              />
              <span>Tear-Away Neck Tag (Enables seamless brand relabeling)</span>
            </label>
          </div>

          {/* Description */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Garment Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 text-xs outline-none"
            />
          </div>
        </form>

        {/* Sticky Footer */}
        <div className="sticky bottom-0 z-10 flex items-center justify-end gap-3 border-t border-border bg-surface px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="garment-form"
            className="rounded-xl bg-foreground px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-background hover:opacity-90 shadow-md"
          >
            Save & Publish Style
          </button>
        </div>
      </div>
    </div>
  );
}






