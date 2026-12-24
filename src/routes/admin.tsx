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
  Cloud,
  RefreshCw,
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
  getColorSwatchStyle,
} from "@/data/products";
import {
  fetchCloudProducts,
  saveCloudProduct,
  deleteCloudProduct,
  fetchCloudCategories,
  addCloudCategory,
} from "@/lib/supabase-db";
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

  // Cloud Database Sync State
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudConnected, setCloudConnected] = useState(false);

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

  const handleManualSync = async () => {
    setCloudSyncing(true);
    try {
      const prods = await fetchCloudProducts();
      if (prods.length > 0) {
        setProductList(prods);
        setCloudConnected(true);
        localStorage.setItem("urbanate_custom_products", JSON.stringify(prods));
        window.dispatchEvent(new Event("urbanate_custom_products_updated"));
        showToast("Synchronized with Cloud DB!");
      } else {
        showToast("Cloud DB is up to date");
      }
    } catch {
      showToast("Could not sync with Cloud DB");
    } finally {
      setCloudSyncing(false);
    }
  };

  const handleAddNewCategory = async (catName: string) => {
    const trimmed = catName.trim();
    if (!trimmed) return;
    const updated = saveCustomCategory(trimmed);
    setLiveCategories(updated);
    showToast(`Category "${trimmed}" added!`);
    await addCloudCategory(trimmed);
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

  // Check PIN session on load and sync from Cloud Database
  useEffect(() => {
    const auth = sessionStorage.getItem("urbanate_admin_auth");
    if (auth === "true") setAuthenticated(true);

    // Initial load from local cache or seed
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
      try {
        localStorage.setItem("urbanate_custom_products", JSON.stringify(seeded));
      } catch {}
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

    // Auto-sync live catalog from Cloud DB
    let isMounted = true;
    async function initCloudSync() {
      setCloudSyncing(true);
      try {
        const [cloudProds, cloudCats] = await Promise.all([
          fetchCloudProducts(),
          fetchCloudCategories(),
        ]);
        if (!isMounted) return;
        if (cloudProds.length > 0) {
          setProductList(cloudProds);
          setCloudConnected(true);
          try {
            localStorage.setItem("urbanate_custom_products", JSON.stringify(cloudProds));
            window.dispatchEvent(new Event("urbanate_custom_products_updated"));
          } catch {}
        }
        if (cloudCats.length > 0) {
          setLiveCategories(cloudCats);
        }
      } catch (err) {
        console.warn("[Admin] Cloud sync error:", err);
      } finally {
        if (isMounted) setCloudSyncing(false);
      }
    }
    initCloudSync();
    return () => {
      isMounted = false;
    };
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

  // Sync products locally and broadcast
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

  // Stock update with Cloud sync
  const handleStockChange = async (productId: string, delta: number) => {
    let changedGarment: BlankGarment | undefined;
    const updated = productList.map((p) => {
      if (p.id === productId) {
        const next = Math.max(0, p.stock + delta);
        const item: BlankGarment = {
          ...p,
          stock: next,
          badge: (next < 10 ? "Low Stock" : undefined) as "Low Stock" | undefined,
        };
        changedGarment = item;
        return item;
      }
      return p;
    });
    persistProducts(updated);
    showToast("Stock updated");

    if (changedGarment) {
      await saveCloudProduct(changedGarment);
    }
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

  // Product Save (Create or Update) + Cloud Sync
  const handleSaveGarment = async (garment: BlankGarment) => {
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

    // Save to Cloud Database
    setCloudSyncing(true);
    const ok = await saveCloudProduct(garment);
    setCloudSyncing(false);
    if (ok) {
      setCloudConnected(true);
      showToast(`Synced "${garment.name}" to Cloud DB!`);
    }
  };

  // Duplicate Garment
  const handleDuplicateGarment = async (g: BlankGarment) => {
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
    await saveCloudProduct(copy);
  };

  // Delete Garment + Cloud Sync
  const handleDeleteGarment = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete "${name}" from your catalog?`)) {
      const updated = productList.filter((p) => p.id !== id);
      persistProducts(updated);
      showToast(`Deleted "${name}"`);

      // Delete from Cloud Database
      setCloudSyncing(true);
      await deleteCloudProduct(id);
      setCloudSyncing(false);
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
    showToast(`Coupon "${c.code}" created!`);
  };

  const handleToggleCoupon = (id: string) => {
    const updated = coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c));
    persistCoupons(updated);
  };

  const handleDeleteCoupon = (id: string) => {
    const updated = coupons.filter((c) => c.id !== id);
    persistCoupons(updated);
    showToast("Coupon deleted");
  };

  // Flash Sale Handler
  const handleFlashSaleUpdate = (patch: Partial<FlashSale>) => {
    const updated = { ...flashSale, ...patch };
    persistFlashSale(updated);
    showToast("Sale settings updated");
  };

  // Quick Restock All Low Stock
  const handleBatchRestock = async () => {
    const updated = productList.map((p) => {
      if (p.stock < 15) {
        return { ...p, stock: 50, badge: undefined as undefined };
      }
      return p;
    });
    persistProducts(updated);
    showToast("Replenished all low-stock items to 50 units");
    for (const item of updated.filter((x) => x.stock === 50)) {
      await saveCloudProduct(item);
    }
  };

  // Metrics
  const totalRevenue = useMemo(() => orders.reduce((acc, o) => acc + o.total, 0), [orders]);
  const totalUnitsInStock = useMemo(() => productList.reduce((acc, p) => acc + p.stock, 0), [productList]);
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
          {/* Cloud Sync Button */}
          <button
            type="button"
            onClick={handleManualSync}
            disabled={cloudSyncing}
            title="Sync latest catalog from Cloud Database"
            className="flex items-center gap-1.5 rounded-2xl border border-border bg-surface px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <Cloud className={cn("h-4 w-4", cloudConnected ? "text-emerald-500" : "text-amber-500")} />
            <span className="hidden sm:inline">{cloudSyncing ? "Syncing..." : "Cloud DB"}</span>
            <RefreshCw className={cn("h-3 w-3", cloudSyncing && "animate-spin")} />
          </button>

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
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{c}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[9px] font-mono",
                      categoryFilter === c ? "bg-background/20 text-background" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}

            {categoryFilter !== "All" && (
              <button
                type="button"
                onClick={() => setCategoryFilter("All")}
                className="text-[11px] font-bold text-primary hover:underline"
              >
                Clear Filter
              </button>
            )}

            {/* Quick Add Category Input */}
            <div className="relative sm:ml-auto">
              {isAddingCategoryBar ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    autoFocus
                    value={newCategoryBarInput}
                    onChange={(e) => setNewCategoryBarInput(e.target.value)}
                    placeholder="New category..."
                    className="w-36 rounded-xl border border-border bg-background px-3 py-1 text-xs font-semibold outline-none focus:border-foreground sm:w-48"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (newCategoryBarInput.trim()) {
                          handleAddNewCategory(newCategoryBarInput);
                          setNewCategoryBarInput("");
                          setIsAddingCategoryBar(false);
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newCategoryBarInput.trim()) {
                        handleAddNewCategory(newCategoryBarInput);
                        setNewCategoryBarInput("");
                        setIsAddingCategoryBar(false);
                      }
                    }}
                    className="rounded-xl bg-foreground px-2.5 py-1 text-xs font-bold uppercase text-background hover:opacity-90"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingCategoryBar(false);
                      setNewCategoryBarInput("");
                    }}
                    className="rounded-xl p-1 text-muted-foreground hover:bg-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingCategoryBar(true)}
                  className="flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1 text-[11px] font-semibold text-muted-foreground hover:border-foreground hover:text-foreground"
                >
                  <Plus className="h-3 w-3" /> Add Category
                </button>
              )}
            </div>
          </div>

          {/* Search, Section & Category Filter */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search garments by name or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-border bg-background py-2 pl-10 pr-4 text-xs font-medium outline-none focus:border-foreground"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Type Filter */}
              <div className="flex rounded-xl border border-border bg-background p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setTypeFilter("all")}
                  className={cn("rounded-lg px-2.5 py-1", typeFilter === "all" && "bg-foreground text-background font-bold")}
                >
                  All ({productList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTypeFilter("blank")}
                  className={cn("rounded-lg px-2.5 py-1", typeFilter === "blank" && "bg-foreground text-background font-bold")}
                >
                  Blanks ({productList.filter((p) => p.productType !== "original").length})
                </button>
                <button
                  type="button"
                  onClick={() => setTypeFilter("original")}
                  className={cn("rounded-lg px-2.5 py-1", typeFilter === "original" && "bg-foreground text-background font-bold")}
                >
                  Originals ({productList.filter((p) => p.productType === "original").length})
                </button>
              </div>

              {/* Category Dropdown */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold outline-none"
              >
                <option value="All">All Categories ({productList.length})</option>
                {liveCategories.map((c) => (
                  <option key={c} value={c}>
                    {c} ({productList.filter((p) => p.category === c).length})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Garments Table */}
          <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/40 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3 pl-6 pr-4">Garment</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Collection</th>
                    <th className="px-4 py-3">Colours</th>
                    <th className="px-4 py-3">Sample Price</th>
                    <th className="px-4 py-3">Bulk Tier</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="py-3 pl-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredProducts.map((p) => {
                    const firstImage = p.colorVariants?.find((c) => c.image)?.image || p.images[0];
                    return (
                      <tr key={p.id} className="transition-colors hover:bg-muted/20">
                        {/* Garment Image & Name */}
                        <td className="py-3 pl-6 pr-4">
                          <div className="flex items-center gap-3">
                            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                              {firstImage ? (
                                <img src={firstImage} alt={p.name} className="h-full w-full object-cover" />
                              ) : (
                                <ImageIcon className="h-5 w-5 text-muted-foreground/60" />
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-foreground">{p.name}</p>
                              <span className="text-[10px] text-muted-foreground">
                                {p.gsm || "Standard Weight"} • {p.fit || "Standard"}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="px-4 py-3 font-semibold text-muted-foreground">{p.category}</td>

                        {/* Collection Type Badge */}
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                              p.productType === "original"
                                ? "border border-purple-500/30 bg-purple-500/10 text-purple-600"
                                : "border border-border bg-muted text-muted-foreground"
                            )}
                          >
                            {p.productType === "original" ? "Original" : "Blank"}
                          </span>
                        </td>

                        {/* Colors */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            {p.colorVariants && p.colorVariants.length > 0 ? (
                              p.colorVariants.slice(0, 4).map((c) => (
                                <span
                                  key={c.name}
                                  title={`${c.name}${c.image ? " (photo attached)" : ""}`}
                                  className="h-3.5 w-3.5 rounded-full border border-neutral-300 shadow-xs"
                                  style={getColorSwatchStyle(c)}
                                />
                              ))
                            ) : (
                              <span className="text-[10px] text-muted-foreground">Standard</span>
                            )}
                            {p.colorVariants && p.colorVariants.length > 4 && (
                              <span className="text-[10px] font-mono text-muted-foreground">
                                +{p.colorVariants.length - 4}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Sample Price */}
                        <td className="px-4 py-3 font-mono font-bold text-foreground">
                          {p.onSale && p.salePrice ? (
                            <span className="text-red-500">{formatPrice(p.salePrice)}</span>
                          ) : (
                            formatPrice(p.price)
                          )}
                        </td>

                        {/* Bulk Price */}
                        <td className="px-4 py-3 font-mono text-muted-foreground">
                          {p.bulkPrice ? formatPrice(p.bulkPrice) : "—"}
                        </td>

                        {/* Stock +/- Buttons */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleStockChange(p.id, -5)}
                              className="flex h-6 w-6 items-center justify-center rounded-lg border border-border bg-background text-xs font-bold hover:bg-muted"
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
                              className="flex h-6 w-6 items-center justify-center rounded-lg border border-border bg-background text-xs font-bold hover:bg-muted"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3 pl-4 pr-6 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleDuplicateGarment(p)}
                              title="Duplicate Garment"
                              className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                setEditingGarment(p);
                                setIsModalOpen(true);
                              }}
                              title="Edit Garment"
                              className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteGarment(p.id, p.name)}
                              title="Delete Garment"
                              className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-muted-foreground">
                        No garments match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: INVENTORY STOCK MATRIX                                */}
      {/* ============================================================ */}
      {activeTab === "inventory" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
                Stock Replenishment & Thresholds
              </h2>
              <p className="text-xs text-muted-foreground">
                Monitor factory stock levels. Items below 15 units are flagged for replenishment.
              </p>
            </div>
            {lowStockCount > 0 && (
              <button
                onClick={handleBatchRestock}
                className="flex items-center gap-2 rounded-2xl bg-foreground px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-background shadow hover:opacity-90"
              >
                <Package className="h-4 w-4" /> Restock All ({lowStockCount}) to 50
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {productList.map((p) => (
              <div key={p.id} className="rounded-3xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-foreground">{p.name}</h3>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                      p.stock < 15 ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600"
                    )}
                  >
                    {p.stock < 15 ? "Low Stock" : "In Stock"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{p.category}</p>

                <div className="mt-4 flex items-center justify-between rounded-2xl border border-border bg-background p-3">
                  <div>
                    <span className="text-[10px] uppercase text-muted-foreground">Units in Workshop</span>
                    <p className="font-mono text-xl font-bold text-foreground">{p.stock}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleStockChange(p.id, -10)}
                      className="rounded-xl border border-border px-3 py-1 font-mono text-xs font-bold hover:bg-muted"
                    >
                      -10
                    </button>
                    <button
                      onClick={() => handleStockChange(p.id, 10)}
                      className="rounded-xl border border-border px-3 py-1 font-mono text-xs font-bold hover:bg-muted"
                    >
                      +10
                    </button>
                    <button
                      onClick={() => handleStockChange(p.id, 50)}
                      className="rounded-xl bg-foreground px-3 py-1 font-mono text-xs font-bold text-background hover:opacity-90"
                    >
                      +50
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {p.sizes.map((s) => (
                    <span key={s} className="rounded-lg border border-border bg-surface px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: DISCOUNTS & PROMOTIONS                                */}
      {/* ============================================================ */}
      {activeTab === "discounts" && (
        <div className="mt-6 space-y-6">
          {/* Flash Sale Card */}
          <div className="rounded-3xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-foreground text-background">
                  <Flame className="h-5 w-5 text-red-500" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
                    Storewide Flash Sale Banner
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Display a promotional announcement bar and calculate automatic cart discounts.
                  </p>
                </div>
              </div>
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={flashSale.enabled}
                  onChange={(e) => handleFlashSaleUpdate({ enabled: e.target.checked })}
                  className="peer sr-only"
                />
                <div className="peer h-6 w-11 rounded-full bg-muted after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-foreground peer-checked:after:translate-x-full" />
              </label>
            </div>

            {flashSale.enabled && (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Sale Title</label>
                  <input
                    type="text"
                    value={flashSale.title}
                    onChange={(e) => handleFlashSaleUpdate({ title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 text-xs font-semibold outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Discount (%)</label>
                  <input
                    type="number"
                    value={flashSale.discountPercent}
                    onChange={(e) => handleFlashSaleUpdate({ discountPercent: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 font-mono text-xs font-semibold outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Badge Text</label>
                  <input
                    type="text"
                    value={flashSale.badgeText}
                    onChange={(e) => handleFlashSaleUpdate({ badgeText: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 text-xs font-semibold outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Coupon Codes */}
          <div className="rounded-3xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
                  Coupon & Promo Codes
                </h2>
                <p className="text-xs text-muted-foreground">
                  Wholesale and sample order coupons accepted at checkout.
                </p>
              </div>
              <button
                onClick={() => setShowAddCouponModal(true)}
                className="flex items-center gap-2 rounded-2xl bg-foreground px-4 py-2 text-xs font-bold uppercase tracking-wider text-background shadow hover:opacity-90"
              >
                <Plus className="h-4 w-4" /> New Coupon
              </button>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/40 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3 pl-4 pr-3">Code</th>
                    <th className="px-3 py-3">Discount</th>
                    <th className="px-3 py-3">Min Order</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {coupons.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pl-4 pr-3 font-mono font-bold text-foreground">{c.code}</td>
                      <td className="px-3 py-3 font-mono">
                        {c.type === "percent" ? `${c.value}% Off` : `R${c.value} Off`}
                      </td>
                      <td className="px-3 py-3 font-mono text-muted-foreground">{formatPrice(c.minOrder)}</td>
                      <td className="px-3 py-3">
                        <button
                          onClick={() => handleToggleCoupon(c.id)}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                            c.active ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"
                          )}
                        >
                          {c.active ? "Active" : "Disabled"}
                        </button>
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right">
                        <button
                          onClick={() => handleDeleteCoupon(c.id)}
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
      {/* TAB 4: ORDERS & DISPATCH                                     */}
      {/* ============================================================ */}
      {activeTab === "orders" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search orders by customer, order # or phone..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="w-full rounded-xl border border-border bg-background py-2 pl-10 pr-4 text-xs font-medium outline-none focus:border-foreground"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="In Production">In Production</option>
                <option value="Dispatched">Dispatched</option>
                <option value="Delivered">Delivered</option>
              </select>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/40 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3 pl-6 pr-3">Order ID</th>
                    <th className="px-3 py-3">Customer</th>
                    <th className="px-3 py-3">Items</th>
                    <th className="px-3 py-3">Total</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="py-3 pl-3 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="transition-colors hover:bg-muted/20">
                      <td className="py-3 pl-6 pr-3 font-mono font-bold text-foreground">#{o.id}</td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-foreground">{o.customer}</p>
                        <p className="text-[10px] text-muted-foreground">{o.phone}</p>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {o.items.map((i) => `${i.name} (${i.size}) x${i.qty}`).join(", ")}
                      </td>
                      <td className="px-3 py-3 font-mono font-bold text-foreground">{formatPrice(o.total)}</td>
                      <td className="px-3 py-3">
                        <select
                          value={o.status}
                          onChange={(e) => handleOrderStatusChange(o.id, e.target.value as StoredOrder["status"])}
                          className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-semibold outline-none"
                        >
                          <option value="Paid">Paid</option>
                          <option value="Pending">Pending</option>
                          <option value="In Production">In Production</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={getWhatsAppAlertLink(o)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-border p-1.5 text-emerald-600 hover:bg-emerald-50"
                            title="Send WhatsApp Order Status"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                          <button
                            onClick={() => setViewingOrder(o)}
                            className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold hover:bg-muted"
                          >
                            View Slip
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted-foreground">
                        No orders recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 5: WHOLESALE TIERS                                       */}
      {/* ============================================================ */}
      {activeTab === "wholesale" && (
        <div className="mt-6 rounded-3xl border border-border bg-surface p-6 space-y-4">
          <h2 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
            Volume & Bulk Tier Matrix
          </h2>
          <p className="text-xs text-muted-foreground">
            Standard pricing automatically applies on bulk quantities during cart checkout.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2">
            <div className="rounded-2xl border border-border bg-background p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Sample Orders</span>
              <p className="mt-1 text-sm font-bold text-foreground">1 – 19 Units</p>
              <p className="mt-2 text-xs text-muted-foreground">Standard sample price per item.</p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Wholesale Tier 1</span>
              <p className="mt-1 text-sm font-bold text-foreground">20 – 49 Units</p>
              <p className="mt-2 text-xs text-muted-foreground">10% automatic bulk discount at checkout.</p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Volume Tier 2</span>
              <p className="mt-1 text-sm font-bold text-foreground">50+ Units</p>
              <p className="mt-2 text-xs text-muted-foreground">20% automatic volume discount applied.</p>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 6: FACTORY SETTINGS                                      */}
      {/* ============================================================ */}
      {activeTab === "settings" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-3xl border border-border bg-surface p-6 space-y-4">
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
              Workshop Contact & Factory Details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Brand Name</label>
                <input
                  type="text"                  disabled
                  value={BRAND_NAME}
                  className="mt-1 w-full rounded-xl border border-border bg-muted/40 p-2.5 text-xs font-semibold text-foreground"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">WhatsApp Dispatch</label>
                <input
                  type="text"
                  disabled
                  value={WHATSAPP}
                  className="mt-1 w-full rounded-xl border border-border bg-muted/40 p-2.5 text-xs font-semibold text-foreground"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Durban Workshop Address</label>
                <input
                  type="text"
                  disabled
                  value={BRAND_ADDRESS}
                  className="mt-1 w-full rounded-xl border border-border bg-muted/40 p-2.5 text-xs font-semibold text-foreground"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: ADD / EDIT BLANK GARMENT                              */}
      {/* ============================================================ */}
      {isModalOpen && (
        <GarmentModal
          initialGarment={editingGarment}
          categoriesList={liveCategories}
          onAddCategory={handleAddNewCategory}
          onClose={() => {
            setIsModalOpen(false);
            setEditingGarment(null);
          }}
          onSave={handleSaveGarment}
        />
      )}

      {/* ============================================================ */}
      {/* MODAL: ADD COUPON                                            */}
      {/* ============================================================ */}
      {showAddCouponModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-2xl">
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
              Create Coupon Code
            </h2>
            <form onSubmit={handleAddCoupon} className="mt-4 space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. FACTORY15"
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 font-mono text-xs font-bold uppercase outline-none focus:border-foreground"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Type</label>
                  <select
                    value={newCoupon.type}
                    onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as "percent" | "fixed" })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 text-xs font-semibold outline-none"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed Rand (ZAR)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Value</label>
                  <input
                    type="number"
                    required
                    value={newCoupon.value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 font-mono text-xs font-bold outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Minimum Order (ZAR)</label>
                <input
                  type="number"
                  value={newCoupon.minOrder}
                  onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 font-mono text-xs font-bold outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCouponModal(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-foreground px-5 py-2 text-xs font-bold uppercase text-background hover:opacity-90"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: ORDER PACKING SLIP                                    */}
      {/* ============================================================ */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h2 className="font-display text-base font-bold uppercase tracking-wider text-foreground">
                  Order #{viewingOrder.id}
                </h2>
                <p className="text-xs text-muted-foreground">{viewingOrder.createdAt}</p>
              </div>
              <button
                onClick={() => setViewingOrder(null)}
                className="rounded-xl border border-border p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="rounded-2xl border border-border bg-background p-4">
                <p className="font-bold text-foreground">{viewingOrder.customer}</p>
                <p className="text-muted-foreground">{viewingOrder.phone}</p>
                <p className="text-muted-foreground">{viewingOrder.email}</p>
                <p className="mt-2 text-foreground">{viewingOrder.address}</p>
              </div>

              <div>
                <h3 className="font-bold uppercase tracking-wider text-muted-foreground text-[10px]">Items</h3>
                <div className="mt-2 divide-y divide-border rounded-2xl border border-border">
                  {viewingOrder.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3">
                      <div>
                        <p className="font-bold text-foreground">{it.name}</p>
                        <p className="text-[10px] text-muted-foreground">Size: {it.size} {it.color ? `• Color: ${it.color}` : ""}</p>
                      </div>
                      <span className="font-mono font-bold text-foreground">x{it.qty}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="font-bold uppercase tracking-wider text-muted-foreground text-[11px]">Total Paid</span>
                <span className="font-mono text-lg font-bold text-foreground">{formatPrice(viewingOrder.total)}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                <Printer className="h-3.5 w-3.5" /> Print Slip
              </button>
              <button
                onClick={() => setViewingOrder(null)}
                className="rounded-xl bg-foreground px-5 py-2 text-xs font-bold uppercase text-background hover:opacity-90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ================================================================
// COMPONENT: GARMENT MODAL (ADD & EDIT)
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
                    placeholder="e.g. Shorts, Caps, Tracksuits"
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
                      style={getColorSwatchStyle(pal)}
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
                      style={getColorSwatchStyle(variant)}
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




                  





