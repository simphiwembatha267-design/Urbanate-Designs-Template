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
  getLiveCategories,
  saveCustomCategory,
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

  // Dynamic Categories
  const [liveCategories, setLiveCategories] = useState<string[]>(() =>
    typeof window !== "undefined" ? getLiveCategories() : [...categories]
  );
  const [isAddingCategoryBar, setIsAddingCategoryBar] = useState(false);
  const [newCategoryBarInput, setNewCategoryBarInput] = useState("");

  // Filters & Search
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [typeFilter, setTypeFilter] = useState<"all" | "blank" | "original">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  // Feedback Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Listen for category updates
  useEffect(() => {
    const handleCategoryUpdate = () => {
      setLiveCategories(getLiveCategories());
    };
    window.addEventListener("urbanate_custom_products_updated", handleCategoryUpdate);
    window.addEventListener("storage", handleCategoryUpdate);
    return () => {
      window.removeEventListener("urbanate_custom_products_updated", handleCategoryUpdate);
      window.removeEventListener("storage", handleCategoryUpdate);
    };
  }, []);

  const handleAddNewCategory = (catName: string) => {
    const trimmed = catName.trim();
    if (!trimmed) return;
    const updated = saveCustomCategory(trimmed);
    setLiveCategories(updated);
    showToast(`Category "${trimmed}" added!`);
  };

  // New Coupon Form State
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

  // Check PIN session on load
  useEffect(() => {
    const auth = sessionStorage.getItem("urbanate_admin_auth");
    if (auth === "true") setAuthenticated(true);

    // Load custom products or seed
    const storedProducts = localStorage.getItem("urbanate_custom_products");
    if (storedProducts) {
      try {
        setProductList(JSON.parse(storedProducts));
      } catch {
        setProductList(defaultProducts as BlankGarment[]);
      }
    } else {
      const seeded: BlankGarment[] = defaultProducts.map((p) => ({
        ...p,
        gsm: p.category === "Hoodies" ? "450 GSM" : p.category === "T-Shirts" ? "240 GSM" : "Heavyweight",
        fabric: "100% Combed Ringspun Cotton",
        fit: "Boxy / Drop-Shoulder",
        bulkPrice: Math.round(p.price * 0.82),
        tearAwayTag: true,
        printMethods: "Screen Print, DTG, Puff Print, Embroidery",
        leadTime: "Immediate Stock (1-3 Days Delivery)",
        productType: p.productType || "blank",
      }));
      setProductList(seeded);
      localStorage.setItem("urbanate_custom_products", JSON.stringify(seeded));
    }

    // Load orders
    const storedOrders = localStorage.getItem("urbanate_orders");
    if (storedOrders) {
      try {
        setOrders(JSON.parse(storedOrders));
      } catch {
        setOrders([]);
      }
    }

    // Load coupons
    const storedCoupons = localStorage.getItem("urbanate_coupons");
    if (storedCoupons) {
      try {
        setCoupons(JSON.parse(storedCoupons));
      } catch {
        setCoupons(DEFAULT_COUPONS);
      }
    } else {
      setCoupons(DEFAULT_COUPONS);
      localStorage.setItem("urbanate_coupons", JSON.stringify(DEFAULT_COUPONS));
    }

    // Load flash sale
    const storedFlashSale = localStorage.getItem("urbanate_flash_sale");
    if (storedFlashSale) {
      try {
        setFlashSale(JSON.parse(storedFlashSale));
      } catch {
        setFlashSale(DEFAULT_FLASH_SALE);
      }
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === ADMIN_PIN) {
      setAuthenticated(true);
      sessionStorage.setItem("urbanate_admin_auth", "true");
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const handleLogout = () => {
    setAuthenticated(false);
    sessionStorage.removeItem("urbanate_admin_auth");
  };

  // Sync products and broadcast
  const persistProducts = (updated: BlankGarment[]) => {
    setProductList(updated);
    try {
      localStorage.setItem("urbanate_custom_products", JSON.stringify(updated));
      window.dispatchEvent(new Event("urbanate_custom_products_updated"));
    } catch {
      alert("Storage limit reached. Try using slightly smaller images.");
    }
  };

  const persistOrders = (updated: StoredOrder[]) => {
    setOrders(updated);
    localStorage.setItem("urbanate_orders", JSON.stringify(updated));
  };

  const persistCoupons = (updated: Coupon[]) => {
    setCoupons(updated);
    localStorage.setItem("urbanate_coupons", JSON.stringify(updated));
  };

  const persistFlashSale = (updated: FlashSale) => {
    setFlashSale(updated);
    localStorage.setItem("urbanate_flash_sale", JSON.stringify(updated));
  };

  // Stock update
  const handleStockChange = (productId: string, delta: number) => {
    const updated = productList.map((p) => {
      if (p.id === productId) {
        const next = Math.max(0, p.stock + delta);
        return {
          ...p,
          stock: next,
          badge: (next < 10 ? "Low Stock" : undefined) as "Low Stock" | undefined,
        };
      }
      return p;
    });
    persistProducts(updated);
    showToast("Stock updated");
  };

  // Order status update
  const handleOrderStatusChange = (orderId: string, status: StoredOrder["status"]) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, status } : o));
    persistOrders(updated);
    showToast(`Order updated to ${status}`);
  };

  const handleCourierUpdate = (orderId: string, courier: string, trackingNumber: string) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, courier, trackingNumber } : o));
    persistOrders(updated);
    showToast("Tracking info saved");
  };

  // Product Save (Create or Update)
  const handleSaveGarment = (garment: BlankGarment) => {
    const exists = productList.some((p) => p.id === garment.id);
    let updated: BlankGarment[];
    if (exists) {
      updated = productList.map((p) => (p.id === garment.id ? garment : p));
      showToast(`Updated "${garment.name}"`);
    } else {
      updated = [garment, ...productList];
      showToast(`Published "${garment.name}"`);
    }
    persistProducts(updated);
    setIsModalOpen(false);
    setEditingGarment(null);
  };

  // Duplicate Garment
  const handleDuplicateGarment = (g: BlankGarment) => {
    const copy: BlankGarment = {
      ...g,
      id: "garment-" + Date.now(),
      slug: g.slug + "-copy-" + Math.floor(Math.random() * 1000),
      name: `${g.name} (Copy)`,
      createdAt: Date.now(),
      sold: 0,
    };
    persistProducts([copy, ...productList]);
    showToast(`Duplicated "${g.name}"`);
  };

  // Delete Garment
  const handleDeleteGarment = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete "${name}" from your blank catalog?`)) {
      const updated = productList.filter((p) => p.id !== id);
      persistProducts(updated);
      showToast(`Deleted "${name}"`);
    }
  };

  // Coupon Handlers
  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;
    const c: Coupon = {
      id: "coup-" + Date.now(),
      code: newCoupon.code.trim().toUpperCase(),
      type: newCoupon.type,
      value: Number(newCoupon.value),
      minOrder: Number(newCoupon.minOrder),
      active: true,
      usageCount: 0,
      createdAt: new Date().toISOString().split("T")[0]!,
    };
    persistCoupons([c, ...coupons]);
    setShowAddCouponModal(false);
    setNewCoupon({ code: "", type: "percent", value: 10, minOrder: 500 });
    showToast(`Coupon "${c.code}" created`);
  };

  const toggleCouponStatus = (id: string) => {
    const updated = coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c));
    persistCoupons(updated);
    showToast("Coupon status updated");
  };

  const deleteCoupon = (id: string) => {
    const updated = coupons.filter((c) => c.id !== id);
    persistCoupons(updated);
    showToast("Coupon deleted");
  };

  // KPI Calculations
  const totalRevenue = useMemo(() => orders.reduce((sum, o) => sum + o.total, 0), [orders]);
  const totalUnitsInStock = useMemo(() => productList.reduce((sum, p) => sum + p.stock, 0), [productList]);
  const lowStockCount = useMemo(() => productList.filter((p) => p.stock < 15).length, [productList]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return productList.filter((p) => {
      const matchCat = categoryFilter === "All" || p.category === categoryFilter;
      const matchType =
        typeFilter === "all"
          ? true
          : typeFilter === "original"
          ? p.productType === "original"
          : p.productType !== "original";
      const matchSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchType && matchSearch;
    });
  }, [productList, categoryFilter, typeFilter, searchQuery]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus = orderStatusFilter === "all" || o.status.toLowerCase() === orderStatusFilter.toLowerCase();
      const matchSearch =
        o.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.customer.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.phone.toLowerCase().includes(orderSearch.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  // Export Orders CSV
  const handleExportCSV = () => {
    const headers = "Order ID,Date,Customer,Phone,Address,Items,Total (ZAR),Status,Courier,Tracking\n";
    const rows = orders
      .map(
        (o) =>
          `"${o.id}","${o.createdAt}","${o.customer}","${o.phone}","${o.address.replace(/"/g, '""')}","${o.items
            .map((i) => `${i.name} (${i.size}) x${i.qty}`)
            .join("; ")}",${o.total},"${o.status}","${o.courier || ""}","${o.trackingNumber || ""}"`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `urbanate_orders_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    showToast("Orders exported as CSV");
  };

  // WhatsApp Alert Link
  const getWhatsAppAlertLink = (order: StoredOrder) => {
    const text = encodeURIComponent(
      `Hello ${order.customer}! Urbanate Designs here regarding your Order #${order.id}.\nStatus: ${order.status}${
        order.trackingNumber ? `\nCourier: ${order.courier || "Courier Guy"} (Waybill: ${order.trackingNumber})` : ""
      }\nThank you for choosing Urbanate Designs Durban!`
    );
    const cleanPhone = order.phone.replace(/[^0-9]/g, "");
    return `https://wa.me/${cleanPhone.startsWith("0") ? "27" + cleanPhone.slice(1) : cleanPhone}?text=${text}`;
  };

  // ================================================================
  // PIN LOCK SCREEN
  // ================================================================
  if (!authenticated) {
    return (
      <div className="flex min-h-[85vh] items-center justify-center px-4 pt-24 sm:pt-28">
        <div className="w-full max-w-sm rounded-3xl border border-border bg-surface p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-foreground text-background">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="font-display text-xl font-bold uppercase tracking-wider text-foreground">
              Factory Admin
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Enter your Durban Factory PIN to manage garments, inventory & orders.
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <input
                type="password"
                maxLength={8}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setPinError(false);
                }}
                placeholder="Enter 4-Digit PIN (Default: 1234)"
                className="w-full rounded-2xl border border-border bg-background px-4 py-3.5 text-center font-mono text-lg font-bold tracking-[0.3em] outline-none transition focus:border-foreground"
                autoFocus
              />
              {pinError && (
                <p className="mt-2 text-center text-xs font-semibold text-destructive">
                  Incorrect factory PIN. Try again.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-foreground py-3.5 text-xs font-bold uppercase tracking-wider text-background shadow transition hover:opacity-90"
            >
              Sign In
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">
              ← Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ================================================================
  // MAIN ADMIN DASHBOARD INTERFACE
  // ================================================================
  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-28 pt-24 sm:pt-28 md:px-10">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-foreground px-5 py-3 text-xs font-bold text-background shadow-2xl transition-all">
          <CheckCircle className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              Factory Dashboard & Wholesale Portal
            </p>
          </div>
          <h1 className="display-sm mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {BRAND_NAME} Management
          </h1>
          <p className="text-xs text-muted-foreground">Durban Central Workshop & Blank Garment Dispatch</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={() => {
              setEditingGarment(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 rounded-2xl bg-foreground px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-background shadow transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" /> Add Item
          </button>

          <Link
            to="/"
            target="_blank"
            className="flex items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <Eye className="h-4 w-4 text-muted-foreground" /> View Store
          </Link>

          <button
            onClick={handleLogout}
            title="Lock Portal"
            className="flex items-center gap-1.5 rounded-2xl border border-border bg-surface px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <Lock className="h-4 w-4" /> Lock
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-3xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Sales</span>
            <DollarSign className="h-4 w-4 text-foreground" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {formatPrice(totalRevenue)}
          </p>
          <span className="mt-1 block text-[10px] text-muted-foreground">{orders.length} orders recorded</span>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Blank Inventory</span>
            <Package className="h-4 w-4 text-foreground" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {totalUnitsInStock} <span className="text-xs font-normal text-muted-foreground">units</span>
          </p>
          <span className="mt-1 block text-[10px] text-muted-foreground">{productList.length} styles active</span>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Low Stock Alert</span>
            <AlertTriangle className={cn("h-4 w-4", lowStockCount > 0 ? "text-amber-500" : "text-muted-foreground")} />
          </div>
          <p className="mt-2 font-mono text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {lowStockCount} <span className="text-xs font-normal text-muted-foreground">under 15</span>
          </p>
          <span className="mt-1 block text-[10px] text-muted-foreground">Requires factory replenishment</span>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Promo</span>
            <Flame className={cn("h-4 w-4", flashSale.enabled ? "text-red-500" : "text-muted-foreground")} />
          </div>
          <p className="mt-2 text-sm font-bold uppercase tracking-tight text-foreground sm:text-base">
            {flashSale.enabled ? flashSale.title : "No Sale Active"}
          </p>
          <span className="mt-1 block text-[10px] text-muted-foreground">
            {flashSale.enabled ? `${flashSale.discountPercent}% Off Storewide` : `${coupons.filter((c) => c.active).length} active coupons`}
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-8 flex gap-1 overflow-x-auto border-b border-border pb-px text-xs font-semibold">
        <button
          onClick={() => setActiveTab("products")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-4 py-3 uppercase tracking-wider transition-colors",
            activeTab === "products"
              ? "border-foreground font-bold text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <ImageIcon className="h-4 w-4" /> Catalog & Photos
        </button>

        <button
          onClick={() => setActiveTab("inventory")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-4 py-3 uppercase tracking-wider transition-colors",
            activeTab === "inventory"
              ? "border-foreground font-bold text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Layers className="h-4 w-4" /> Stock Matrix
        </button>

        <button
          onClick={() => setActiveTab("discounts")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-4 py-3 uppercase tracking-wider transition-colors",
            activeTab === "discounts"
              ? "border-foreground font-bold text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Percent className="h-4 w-4" /> Discounts & Sales
        </button>

        <button
          onClick={() => setActiveTab("orders")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-4 py-3 uppercase tracking-wider transition-colors",
            activeTab === "orders"
              ? "border-foreground font-bold text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <ShoppingCart className="h-4 w-4" /> Orders ({orders.length})
        </button>

        <button
          onClick={() => setActiveTab("wholesale")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-4 py-3 uppercase tracking-wider transition-colors",
            activeTab === "wholesale"
              ? "border-foreground font-bold text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <TrendingUp className="h-4 w-4" /> Volume Tiers
        </button>

        <button
          onClick={() => setActiveTab("settings")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-4 py-3 uppercase tracking-wider transition-colors",
            activeTab === "settings"
              ? "border-foreground font-bold text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Settings className="h-4 w-4" /> Workshop Info
        </button>
      </div>

      {/* ============================================================ */}
      {/* TAB 1: GARMENTS & PHOTO MANAGER                              */}
      {/* ============================================================ */}
      {activeTab === "products" && (
        <div className="mt-6 space-y-4">
          {/* Categories Quick Manager Bar */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-3.5">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Categories:
            </span>
            {liveCategories.map((c) => {
              const count = productList.filter((p) => p.category === c).length;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategoryFilter(categoryFilter === c ? "All" : c)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors",
                    categoryFilter === c
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-foreground hover:border-foreground/40"
                  )}
                >
                  {c}
                  <span className="text-[10px] opacity-60">({count})</span>
                </button>
              );
            })}

            {isAddingCategoryBar ? (
              <div className="inline-flex items-center gap-1.5 sm:ml-auto">
                <input
                  type="text"
                  autoFocus
                  placeholder="New category..."
                  value={newCategoryBarInput}
                  onChange={(e) => setNewCategoryBarInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (newCategoryBarInput.trim()) {
                        handleAddNewCategory(newCategoryBarInput.trim());
                        setNewCategoryBarInput("");
                        setIsAddingCategoryBar(false);
                      }
                    }
                  }}
                  className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs font-medium outline-none focus:border-foreground"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newCategoryBarInput.trim()) {
                      handleAddNewCategory(newCategoryBarInput.trim());
                      setNewCategoryBarInput("");
                      setIsAddingCategoryBar(false);
                    }
                  }}
                  className="h-8 rounded-lg bg-foreground px-3 text-[11px] font-bold uppercase tracking-wider text-background"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCategoryBar(false);
                    setNewCategoryBarInput("");
                  }}
                  className="h-8 rounded-lg border border-border px-2 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingCategoryBar(true)}
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary transition-colors hover:border-primary hover:bg-primary/5 sm:ml-auto"
              >
                <Plus className="h-3 w-3" /> Add Category
              </button>
            )}
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Search */}
            <div className="relative max-w-sm flex-1">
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
                {liveCategories.map((c) => (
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
                  <th className="px-4 py-3">Factory Stock</th>
                  <th className="px-4 py-3">Colorways</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredProducts.map((p) => {
                  const hasImage = p.images && p.images.length > 0;
                  return (
                    <tr key={p.id} className="hover:bg-muted/20">
                      {/* Photo + Title */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-background">
                            {hasImage ? (
                              <img
                                src={p.images[0]}
                                alt={p.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-5 w-5 text-muted-foreground/40" />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-foreground">{p.name}</p>
                            <p className="font-mono text-[10px] text-muted-foreground">
                              {p.gsm || "Custom Blank"} · {p.sizes.join(", ")}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Collection Type Badge */}
                      <td className="px-4 py-3 font-medium">
                        {p.productType === "original" ? (
                          <span className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-0.5 text-[10px] font-bold text-neutral-100">
                            Original
                          </span>
                        ) : (
                          <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            Blank
                          </span>
                        )}
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3 font-medium text-muted-foreground">{p.category}</td>

                      {/* Sample Price */}
                      <td className="px-4 py-3 font-mono font-bold text-foreground">
                        {p.onSale && p.salePrice ? (
                          <div>
                            <span className="text-red-500">{formatPrice(p.salePrice)}</span>
                            <span className="ml-1 text-[10px] line-through text-muted-foreground">
                              {formatPrice(p.price)}
                            </span>
                          </div>
                        ) : (
                          formatPrice(p.price)
                        )}
                      </td>

                      {/* Bulk Price */}
                      <td className="px-4 py-3 font-mono text-muted-foreground">
                        {p.bulkPrice ? formatPrice(p.bulkPrice) : "—"}
                      </td>

                      {/* Stock Adjust */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleStockChange(p.id, -5)}
                            className="flex h-6 w-6 items-center justify-center rounded-lg border border-border bg-background font-mono text-xs hover:bg-muted"
                          >
                            -
                          </button>
                          <span
                            className={cn(
                              "min-w-8 text-center font-mono font-bold",
                              p.stock < 15 ? "text-amber-500" : "text-foreground"
                            )}
                          >
                            {p.stock}
                          </span>
                          <button
                            onClick={() => handleStockChange(p.id, 5)}
                            className="flex h-6 w-6 items-center justify-center rounded-lg border border-border bg-background font-mono text-xs hover:bg-muted"
                          >
                            +
                          </button>
                        </div>
                      </td>

                      {/* Colorways */}
                      <td className="px-4 py-3">
                        <div className="flex -space-x-1">
                          {(p.colorVariants || DEFAULT_BLANK_COLORS).slice(0, 5).map((c, i) => (
                            <span
                              key={i}
                              title={c.name}
                              className="h-4 w-4 rounded-full border border-border shadow-xs"
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                          {(p.colorVariants || []).length > 5 && (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-muted text-[8px] font-bold">
                              +{(p.colorVariants || []).length - 5}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleDuplicateGarment(p)}
                            title="Duplicate Garment"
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
                            onClick={() => handleDeleteGarment(p.id, p.name)}
                            title="Delete Garment"
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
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

      {/* ============================================================ */}
      {/* TAB 2: INVENTORY & VARIANT MATRIX                            */}
      {/* ============================================================ */}
      {activeTab === "inventory" && (
        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {productList.map((p) => (
              <div key={p.id} className="rounded-3xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h3 className="font-bold text-foreground">{p.name}</h3>
                    <p className="text-[11px] text-muted-foreground">
                      {p.category} · {p.productType === "original" ? "Original" : "Blank"}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-lg px-2.5 py-1 font-mono text-xs font-bold",
                      p.stock < 15 ? "bg-amber-500/10 text-amber-500" : "bg-muted text-foreground"
                    )}
                  >
                    {p.stock} Units
                  </span>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Sizes Available:</span>
                    <span className="font-mono font-semibold">{p.sizes.join(", ")}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Sample / Wholesale:</span>
                    <span className="font-mono font-semibold">
                      {formatPrice(p.price)} / {p.bulkPrice ? formatPrice(p.bulkPrice) : "—"}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex gap-2">
                  <button
                    onClick={() => handleStockChange(p.id, -10)}
                    className="flex-1 rounded-xl border border-border py-2 text-xs font-bold text-muted-foreground hover:bg-muted"
                  >
                    -10 Stock
                  </button>
                  <button
                    onClick={() => handleStockChange(p.id, 25)}
                    className="flex-1 rounded-xl bg-foreground py-2 text-xs font-bold text-background hover:opacity-90"
                  >
                    +25 Restock
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: DISCOUNTS & SALES                                     */}
      {/* ============================================================ */}
      {activeTab === "discounts" && (
        <div className="mt-6 space-y-6">
          {/* Flash Sale Banner Setting */}
          <div className="rounded-3xl border border-border bg-surface p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-red-500" />
                  <h3 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
                    Storewide Flash Sale Banner
                  </h3>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Displays an active discount announcement on the homepage and products.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...flashSale, enabled: !flashSale.enabled };
                    persistFlashSale(next);
                    showToast(next.enabled ? "Flash Sale Activated!" : "Flash Sale Disabled");
                  }}
                  className={cn(
                    "rounded-xl px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition",
                    flashSale.enabled
                      ? "bg-red-500 text-white shadow-md shadow-red-500/20"
                      : "border border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {flashSale.enabled ? "Flash Sale Active" : "Enable Flash Sale"}
                </button>
              </div>
            </div>

            {flashSale.enabled && (
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Sale Title
                  </label>
                  <input
                    type="text"
                    value={flashSale.title}
                    onChange={(e) => persistFlashSale({ ...flashSale, title: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    value={flashSale.discountPercent}
                    onChange={(e) => persistFlashSale({ ...flashSale, discountPercent: Number(e.target.value) })}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-mono text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Badge Text
                  </label>
                  <input
                    type="text"
                    value={flashSale.badgeText}
                    onChange={(e) => persistFlashSale({ ...flashSale, badgeText: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 text-xs font-bold outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Coupon Codes Manager */}
          <div className="rounded-3xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
                  Coupon & Promo Codes
                </h3>
                <p className="text-xs text-muted-foreground">
                  Codes entered by brand clients at checkout.
                </p>
              </div>
              <button
                onClick={() => setShowAddCouponModal(true)}
                className="flex items-center gap-1.5 rounded-xl bg-foreground px-4 py-2 text-xs font-bold uppercase tracking-wider text-background"
              >
                <Plus className="h-4 w-4" /> Add Coupon
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-2.5">Code</th>
                    <th className="py-2.5">Discount</th>
                    <th className="py-2.5">Min Order</th>
                    <th className="py-2.5">Uses</th>
                    <th className="py-2.5">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {coupons.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 font-mono font-bold text-foreground">{c.code}</td>
                      <td className="py-3 font-mono font-semibold">
                        {c.type === "percent" ? `${c.value}% OFF` : `R${c.value} OFF`}
                      </td>
                      <td className="py-3 font-mono text-muted-foreground">{formatPrice(c.minOrder)}</td>
                      <td className="py-3 font-mono">{c.usageCount}</td>
                      <td className="py-3">
                        <button
                          onClick={() => toggleCouponStatus(c.id)}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                            c.active ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"
                          )}
                        >
                          {c.active ? "Active" : "Disabled"}
                        </button>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => deleteCoupon(c.id)}
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4: ORDERS & DISPATCH TRACKER                             */}
      {/* ============================================================ */}
      {activeTab === "orders" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by customer, phone, order ID..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-4 text-xs font-medium outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="paid">Paid</option>
                <option value="in production">In Production</option>
                <option value="dispatched">Dispatched</option>
                <option value="delivered">Delivered</option>
              </select>

              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                <Download className="h-4 w-4" /> Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Garments Ordered</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Dispatch & Alert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                      No orders matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-mono font-bold text-foreground">{o.id}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{o.customer}</p>
                        <p className="text-[10px] text-muted-foreground">{o.phone}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {o.items.map((i) => `${i.name} (${i.size}) x${i.qty}`).join(", ")}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-foreground">{formatPrice(o.total)}</td>
                      <td className="px-4 py-3">
                        <select
                          value={o.status}
                          onChange={(e) => handleOrderStatusChange(o.id, e.target.value as StoredOrder["status"])}
                          className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-bold outline-none"
                        >
                          <option value="Paid">Paid</option>
                          <option value="In Production">In Production</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={getWhatsAppAlertLink(o)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Send WhatsApp Dispatch Notice"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-600 hover:bg-emerald-500/20"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                          </a>
                          <button
                            onClick={() => setViewingOrder(o)}
                            className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted"
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 5: WHOLESALE VOLUME TIERS                                */}
      {/* ============================================================ */}
      {activeTab === "wholesale" && (
        <div className="mt-6 rounded-3xl border border-border bg-surface p-6">
          <h3 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
            Manufacturer Bulk Pricing Tiers
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Automatic discounts applied to bulk orders across all blank garments.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-border bg-background p-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Tier 1</span>
              <p className="mt-1 text-base font-bold text-foreground">1 – 9 Units</p>
              <p className="mt-2 text-xs text-muted-foreground">Standard Sample Price</p>
              <span className="mt-3 block font-mono text-xs font-bold text-primary">0% Off</span>
            </div>

            <div className="rounded-2xl border border-border bg-background p-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Tier 2</span>
              <p className="mt-1 text-base font-bold text-foreground">10 – 49 Units</p>
              <p className="mt-2 text-xs text-muted-foreground">Brand Starter Bulk Tier</p>
              <span className="mt-3 block font-mono text-xs font-bold text-emerald-500">10% Off Applied</span>
            </div>

            <div className="rounded-2xl border border-border bg-background p-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Tier 3</span>
              <p className="mt-1 text-base font-bold text-foreground">50+ Units</p>
              <p className="mt-2 text-xs text-muted-foreground">Factory Master Production Tier</p>
              <span className="mt-3 block font-mono text-xs font-bold text-emerald-500">20% Off Applied</span>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 6: WORKSHOP & FACTORY SETTINGS                           */}
      {/* ============================================================ */}
      {activeTab === "settings" && (
        <div className="mt-6 max-w-xl rounded-3xl border border-border bg-surface p-6">
          <h3 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
            Durban Workshop Configuration
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            These factory contact details power your customer WhatsApp and receipt dispatch.
          </p>

          <div className="mt-5 space-y-3 text-xs">
            <div className="border-b border-border pb-2">
              <p className="text-[10px] uppercase text-muted-foreground">Manufacturer Name</p>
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
          categoriesList={liveCategories}
          onAddCategory={handleAddNewCategory}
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
  categoriesList: string[];
  onAddCategory: (categoryName: string) => void;
  onClose: () => void;
  onSave: (garment: BlankGarment) => void;
}

function GarmentModal({
  initialGarment,
  categoriesList,
  onAddCategory,
  onClose,
  onSave,
}: GarmentModalProps) {
  const [productType, setProductType] = useState<"blank" | "original">(
    initialGarment?.productType || "blank"
  );
  const [name, setName] = useState(initialGarment?.name || "");
  const [category, setCategory] = useState<string>(
    initialGarment?.category || (categoriesList[0] ?? "T-Shirts")
  );
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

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
      } else {
        return [...prev, paletteColor];
      }
    });
  };

  const handleColorPhotoUpload = async (colorName: string, file: File) => {
    const base64 = await compressImageFile(file, 1000, 0.75);
    setColorVariants((prev) =>
      prev.map((c) => (c.name.toLowerCase() === colorName.toLowerCase() ? { ...c, image: base64 } : c))
    );
  };

  const removeColorPhoto = (colorName: string) => {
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

    const allAttachedPhotos: string[] = colorVariants
      .map((c) => c.image)
      .filter((img): img is string => Boolean(img));

    const finalImages =
      allAttachedPhotos.length > 0 ? allAttachedPhotos : initialGarment?.images || [];

    const garmentToSave: BlankGarment = {
      id: initialGarment?.id || "garment-" + Date.now(),
      slug:
        initialGarment?.slug ||
        name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString().slice(-4),
      name: name.trim(),
      price: Number(price),
      bulkPrice: Number(bulkPrice),
      category,
      productType,
      images: finalImages,
      colorVariants,
      sizes: sizes.length > 0 ? sizes : ["One Size"],
      stock: Number(stock),
      gsm,
      fabric,
      fit,
      printMethods,
      tearAwayTag,
      leadTime: "Immediate Dispatch (1-3 Days)",
      description: description.trim(),
      createdAt: initialGarment?.createdAt || Date.now(),
      sold: initialGarment?.sold || 0,
      onSale,
      salePrice: onSale ? Number(salePrice) : undefined,
    };

    onSave(garmentToSave);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-3 pt-6 backdrop-blur-sm sm:p-6 sm:pt-10">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-6 py-4">
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
              {initialGarment ? `Edit: ${initialGarment.name}` : "Add Item"}
            </h2>
            <p className="text-xs text-muted-foreground">Configure specs, colorways, photos and pricing</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border p-2 text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="garment-form" onSubmit={handleSubmit} className="flex-1 space-y-6 overflow-y-auto p-6 text-xs">
          {/* Collection Type Selector */}
          <div className="rounded-2xl border border-border bg-background p-4">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Storefront Section
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setProductType("blank")}
                className={cn(
                  "flex flex-col items-start rounded-xl border p-3 text-left transition",
                  productType === "blank"
                    ? "border-foreground bg-foreground text-background shadow-sm"
                    : "border-border bg-surface text-foreground hover:border-foreground/40"
                )}
              >
                <span className="text-xs font-bold uppercase tracking-wider">Blank Garment</span>
                <span
                  className={cn(
                    "mt-0.5 text-[10px]",
                    productType === "blank" ? "text-background/80" : "text-muted-foreground"
                  )}
                >
                  Shows on the default Blanks storefront
                </span>
              </button>

              <button
                type="button"
                onClick={() => setProductType("original")}
                className={cn(
                  "flex flex-col items-start rounded-xl border p-3 text-left transition",
                  productType === "original"
                    ? "border-foreground bg-foreground text-background shadow-sm"
                    : "border-border bg-surface text-foreground hover:border-foreground/40"
                )}
              >
                <span className="text-xs font-bold uppercase tracking-wider">Urbanate Original</span>
                <span
                  className={cn(
                    "mt-0.5 text-[10px]",
                    productType === "original" ? "text-background/80" : "text-muted-foreground"
                  )}
                >
                  Shows under the Urbanate Originals tab
                </span>
              </button>
            </div>
          </div>

          {/* Title & Category */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Item Title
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
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => setIsAddingCategory((prev) => !prev)}
                  className="text-[11px] font-bold uppercase tracking-wider text-primary hover:underline"
                >
                  {isAddingCategory ? "Close" : "+ Add New"}
                </button>
              </div>

              {isAddingCategory ? (
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    autoFocus
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="e.g. Shorts, Tracksuits, Caps"
                    className="w-full rounded-xl border border-border bg-background p-2.5 text-xs font-semibold outline-none focus:border-foreground"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (newCategoryName.trim()) {
                          const val = newCategoryName.trim();
                          onAddCategory(val);
                          setCategory(val);
                          setNewCategoryName("");
                          setIsAddingCategory(false);
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newCategoryName.trim()) {
                        const val = newCategoryName.trim();
                        onAddCategory(val);
                        setCategory(val);
                        setNewCategoryName("");
                        setIsAddingCategory(false);
                      }
                    }}
                    className="shrink-0 rounded-xl bg-foreground px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-background hover:opacity-90"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingCategory(false);
                      setNewCategoryName("");
                    }}
                    className="shrink-0 rounded-xl border border-border px-3 text-xs text-muted-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <select
                  value={category}
                  onChange={(e) => {
                    if (e.target.value === "__add_new__") {
                      setIsAddingCategory(true);
                    } else {
                      setCategory(e.target.value);
                    }
                  }}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-semibold outline-none"
                >
                  {categoriesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__add_new__">+ Add new category...</option>
                </select>
              )}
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
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Total Stock
              </label>
              <input
                type="number"
                required
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-mono font-bold outline-none"
              />
            </div>
          </div>

          {/* ======================================================== */}
          {/* COLORWAYS & COLOR PHOTO ATTACHMENT                       */}
          {/* ======================================================== */}
          <div className="rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Colorways & Color Photos
                </label>
                <p className="text-[10px] text-muted-foreground">
                  Tap swatches to enable colors. Attach photo to switch automatically when customers click that color.
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-foreground">
                {colorVariants.length} Active
              </span>
            </div>

            {/* Swatch Palette Selector */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {BLANK_COLOR_PALETTE.map((pal) => {
                const isSelected = colorVariants.some(
                  (c) => c.name.toLowerCase() === pal.name.toLowerCase()
                );
                return (
                  <button
                    key={pal.name}
                    type="button"
                    onClick={() => toggleColorVariant(pal)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition",
                      isSelected
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-surface text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-neutral-400"
                      style={{ backgroundColor: pal.hex }}
                    />
                    {pal.name}
                  </button>
                );
              })}
            </div>

            {/* Per-Color Photo Uploader Cards */}
            <div className="mt-4 space-y-2">
              {colorVariants.map((variant) => (
                <div
                  key={variant.name}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface p-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-6 w-6 rounded-full border border-border shadow-xs"
                      style={{ backgroundColor: variant.hex }}
                    />
                    <div>
                      <p className="font-bold text-foreground">{variant.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {variant.image ? "Photo linked" : "No photo attached"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {variant.image ? (
                      <div className="flex items-center gap-2">
                        <img
                          src={variant.image}
                          alt={variant.name}
                          className="h-9 w-9 rounded-lg border border-border object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeColorPhoto(variant.name)}
                          className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-destructive"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-1.5 text-[11px] font-semibold text-muted-foreground hover:border-foreground hover:text-foreground">
                        <Upload className="h-3.5 w-3.5" /> Attach Photo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleColorPhotoUpload(variant.name, file);
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sizes */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Sizes Available
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {ALL_SIZES.map((size) => {
                const active = sizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => toggleSize(size)}
                    className={cn(
                      "rounded-xl border px-3 py-2 font-mono text-xs font-bold transition",
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manufacturing Specs (GSM, Fabric, Fit) */}
          <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Garment & Brand Label Specs
            </span>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[10px] uppercase text-muted-foreground">GSM / Weight</label>
                <input
                  type="text"
                  value={gsm}
                  onChange={(e) => setGsm(e.target.value)}
                  placeholder="e.g. 240 GSM Heavyweight"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs font-semibold outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase text-muted-foreground">Fabric Composition</label>
                <input
                  type="text"
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  placeholder="100% Cotton"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs font-semibold outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase text-muted-foreground">Fit Profile</label>
                <input
                  type="text"
                  value={fit}
                  onChange={(e) => setFit(e.target.value)}
                  placeholder="Boxy / Drop-Shoulder"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs font-semibold outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase text-muted-foreground">Print Methods Supported</label>
              <input
                type="text"
                value={printMethods}
                onChange={(e) => setPrintMethods(e.target.value)}
                placeholder="Screen Print, DTG, Puff Print, Embroidery"
                className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs font-semibold outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="tearAway"
                checked={tearAwayTag}
                onChange={(e) => setTearAwayTag(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              <label htmlFor="tearAway" className="font-semibold text-foreground">
                Tear-Away Manufacturer Tag (Ready for Brand Relabeling)
              </label>
            </div>
          </div>

          {/* Sale Toggle & Sale Price */}
          <div className="rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-foreground">Put Item on Sale</span>
                <p className="text-[10px] text-muted-foreground">Applies a sale discount badge on the card</p>
              </div>
              <input
                type="checkbox"
                checked={onSale}
                onChange={(e) => setOnSale(e.target.checked)}
                className="h-5 w-5 rounded"
              />
            </div>

            {onSale && (
              <div className="mt-3">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Sale Price (ZAR)
                </label>
                <input
                  type="number"
                  value={salePrice}
                  onChange={(e) => setSalePrice(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-3 font-mono font-bold outline-none"
                />
              </div>
            )}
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
            className="rounded-xl bg-foreground px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-background shadow-md hover:opacity-90"
          >
            Save & Publish Style
          </button>
        </div>
      </div>
    </div>
  );
}

                  





