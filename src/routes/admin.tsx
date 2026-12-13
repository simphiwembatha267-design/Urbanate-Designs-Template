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
  ArrowUpDown,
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
} from "@/data/products";
import { cn } from "@/lib/utils";
import {
  type ColorVariant,
  BLANK_COLOR_PALETTE,
  DEFAULT_BLANK_COLORS,
} from "@/components/admin/ColorwayManager";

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
  reference: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  items: OrderItem[];
  total: number;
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
  title: "MID-SEASON FACTORY SPECIAL",
  discountPercent: 15,
  badgeText: "15% OFF BLANKS",
};

// Client-side photo compression to keep storage well within browser limits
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

  const [activeTab, setActiveTab] = useState<
    "products" | "inventory" | "discounts" | "orders" | "wholesale" | "settings"
  >("products");

  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [orderSearch, setOrderSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [viewingOrder, setViewingOrder] = useState<StoredOrder | null>(null);

  const [productList, setProductList] = useState<BlankGarment[]>(defaultProducts as BlankGarment[]);
  const [catalogFilter, setCatalogFilter] = useState<string>("All");
  const [editingGarment, setEditingGarment] = useState<BlankGarment | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [coupons, setCoupons] = useState<Coupon[]>(DEFAULT_COUPONS);
  const [flashSale, setFlashSale] = useState<FlashSale>(DEFAULT_FLASH_SALE);
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    type: "percent" as "percent" | "fixed",
    value: 10,
    minOrder: 500,
  });

  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryFilter, setInventoryFilter] = useState<"all" | "low" | "out">("all");

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    const isAuth = sessionStorage.getItem("urbanate_admin_auth");
    if (isAuth === "true") setAuthenticated(true);

    try {
      const savedOrders = localStorage.getItem("urbanate_orders");
      if (savedOrders) setOrders(JSON.parse(savedOrders));
    } catch (e) {
      console.error(e);
    }

    try {
      const savedProducts = localStorage.getItem("urbanate_custom_products");
      if (savedProducts) {
        const parsed: BlankGarment[] = JSON.parse(savedProducts);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setProductList(parsed);
        }
      }
    } catch (e) {
      console.error(e);
    }

    try {
      const savedCoupons = localStorage.getItem("urbanate_coupons");
      if (savedCoupons) setCoupons(JSON.parse(savedCoupons));
    } catch (e) {
      console.error(e);
    }

    try {
      const savedFlashSale = localStorage.getItem("urbanate_flash_sale");
      if (savedFlashSale) setFlashSale(JSON.parse(savedFlashSale));
    } catch (e) {
      console.error(e);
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

  // Sync Products to LocalStorage & broadcast to store
  const persistProducts = (updated: BlankGarment[]) => {
    setProductList(updated);
    try {
      localStorage.setItem("urbanate_custom_products", JSON.stringify(updated));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("urbanate_custom_products_updated"));
      }
    } catch (e) {
      console.error("Storage limit reached:", e);
      showToast("Storage full: please delete unused styles or use image URLs.");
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
      showToast(`Updated style: ${garment.name}`);
    } else {
      updated = [garment, ...productList];
      showToast(`Added blank style: ${garment.name}`);
    }
    persistProducts(updated);
    setIsModalOpen(false);
    setEditingGarment(null);
  };

  const handleDeleteProduct = (id: string, name: string) => {
    if (confirm(`Remove "${name}" from blanks catalog?`)) {
      const updated = productList.filter((p) => p.id !== id);
      persistProducts(updated);
      showToast(`Removed style: ${name}`);
    }
  };

  const handleDuplicateProduct = (item: BlankGarment) => {
    const dup: BlankGarment = {
      ...item,
      id: `urb-blank-${Date.now()}`,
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
        const next = Math.max(0, (p.stock || 0) + delta);
        return { ...p, stock: next };
      }
      return p;
    });
    persistProducts(updated);
  };

  const handleSetStock = (id: string, exact: number) => {
    const updated = productList.map((p) => {
      if (p.id === id) {
        return { ...p, stock: Math.max(0, exact) };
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
      code: newCoupon.code.toUpperCase().trim(),
      type: newCoupon.type,
      value: Number(newCoupon.value),
      minOrder: Number(newCoupon.minOrder),
      active: true,
      usageCount: 0,
      createdAt: new Date().toISOString().split("T")[0]!,
    };
    persistCoupons([item, ...coupons]);
    setShowAddCouponModal(false);
    setNewCoupon({ code: "", type: "percent", value: 10, minOrder: 500 });
    showToast(`Coupon created: ${item.code}`);
  };

  const handleToggleCoupon = (id: string) => {
    const updated = coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c));
    persistCoupons(updated);
  };

  const handleDeleteCoupon = (id: string, code: string) => {
    if (confirm(`Delete coupon "${code}"?`)) {
      const updated = coupons.filter((c) => c.id !== id);
      persistCoupons(updated);
      showToast(`Deleted coupon: ${code}`);
    }
  };

  const handleBatchRestock = (amount: number) => {
    if (confirm(`Add +${amount} units to ALL blank garments?`)) {
      const updated = productList.map((p) => ({ ...p, stock: (p.stock || 0) + amount }));
      persistProducts(updated);
      showToast(`Added +${amount} units to factory stock.`);
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesSearch =
        o.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.reference.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.email.toLowerCase().includes(orderSearch.toLowerCase()) ||
        (o.trackingNumber && o.trackingNumber.toLowerCase().includes(orderSearch.toLowerCase()));
      const matchesStatus = statusFilter === "All" || o.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, orderSearch, statusFilter]);

  const filteredProducts = useMemo(() => {
    return productList.filter((p) => {
      if (catalogFilter === "All") return true;
      if (catalogFilter === "On Sale") return p.onSale;
      return p.category === catalogFilter;
    });
  }, [productList, catalogFilter]);

  const filteredInventory = useMemo(() => {
    return productList.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(inventorySearch.toLowerCase());
      const stock = p.stock || 0;
      let matchesStatus = true;
      if (inventoryFilter === "low") matchesStatus = stock > 0 && stock <= 15;
      if (inventoryFilter === "out") matchesStatus = stock === 0;
      return matchesSearch && matchesStatus;
    });
  }, [productList, inventorySearch, inventoryFilter]);

  const metrics = useMemo(() => {
    const paidOrders = orders.filter((o) => o.status === "Paid" || o.status === "Dispatched" || o.status === "Delivered");
    const totalSales = paidOrders.reduce((acc, o) => acc + o.total, 0);
    const pendingCount = orders.filter((o) => o.status === "Pending" || o.status === "In Production").length;
    const lowStockCount = productList.filter((p) => (p.stock || 0) <= 15).length;
    const activeStyles = productList.length;
    const totalInventoryUnits = productList.reduce((acc, p) => acc + (p.stock || 0), 0);
    return { totalSales, pendingCount, lowStockCount, activeStyles, totalInventoryUnits };
  }, [orders, productList]);

  const sendWhatsAppUpdate = (order: StoredOrder) => {
    const cleanPhone = order.phone.replace(/[^0-9]/g, "");
    const formattedPhone = cleanPhone.startsWith("0") ? `27${cleanPhone.slice(1)}` : cleanPhone;
    const msg = encodeURIComponent(
      `Hello ${order.customerName}! Your manufacturing order #${order.reference} from Urbanate Designs has been updated to "${order.status}". ${
        order.trackingNumber ? `Courier: ${order.courier || "Courier"} | Tracking: ${order.trackingNumber}` : ""
      } Thank you for your business!`
    );
    window.open(`https://wa.me/${formattedPhone}?text=${msg}`, "_blank");
  };

  // Lock Screen
  if (!authenticated) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-20">
        <div className="w-full max-w-sm rounded-3xl border border-border bg-surface p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-display text-xl font-bold uppercase tracking-tight">Urbanate Admin</h1>
          <p className="mt-1 text-xs text-muted-foreground">Apparel Blanks Fulfillment & Stock Portal</p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <input
                type="password"
                maxLength={4}
                autoFocus
                placeholder="Enter 4-Digit PIN"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setPinError(false);
                }}
                className={cn(
                  "w-full rounded-2xl border bg-background py-3 text-center text-lg font-bold tracking-widest outline-none transition-colors",
                  pinError ? "border-destructive text-destructive" : "border-border focus:border-foreground"
                )}
              />
              {pinError && <p className="mt-2 text-xs text-destructive">Incorrect PIN. Default is 1234</p>}
            </div>
            <button
              type="submit"
              className="w-full rounded-2xl bg-primary py-3 text-xs font-semibold uppercase tracking-wider text-primary-foreground shadow-lg transition-transform active:scale-95"
            >
              Sign In
            </button>
          </form>
          <p className="mt-4 text-[11px] text-muted-foreground">Default PIN is 1234</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-28 pt-24 sm:pt-28 md:px-10">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-2xl bg-foreground px-5 py-3 text-xs font-semibold text-background shadow-2xl transition-all">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="eyebrow text-emerald-600 dark:text-emerald-400">Factory Dashboard</span>
          </div>
          <h1 className="display-xl mt-2 text-3xl font-bold uppercase tracking-tight">Urbanate Factory Portal</h1>
          <p className="text-xs text-muted-foreground">Apparel blanks catalog, photos, inventory & order dispatch</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold uppercase tracking-wider text-foreground hover:bg-muted"
          >
            <Eye className="h-3.5 w-3.5" /> View Store
          </Link>
          <button
            onClick={handleLogout}
            className="rounded-full border border-border px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors"
          >
            Lock
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Paid Sales</span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-xl font-bold">{formatPrice(metrics.totalSales)}</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Production / Pending</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-xl font-bold">{metrics.pendingCount} orders</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Active Styles</span>
            <Package className="h-4 w-4 text-blue-500" />
          </div>
          <p className="mt-2 text-xl font-bold">{metrics.activeStyles} blanks</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Low Stock Warnings</span>
            <AlertTriangle className={cn("h-4 w-4", metrics.lowStockCount > 0 ? "text-rose-500" : "text-muted-foreground")} />
          </div>
          <p className={cn("mt-2 text-xl font-bold", metrics.lowStockCount > 0 ? "text-rose-600" : "")}>
            {metrics.lowStockCount} styles
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-border pb-2">
        <button
          onClick={() => setActiveTab("products")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors shrink-0",
            activeTab === "products" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          <Package className="h-4 w-4" /> Products & Photos ({productList.length})
        </button>

        <button
          onClick={() => setActiveTab("inventory")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors shrink-0",
            activeTab === "inventory" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          <Layers className="h-4 w-4" /> Inventory Matrix
          {metrics.lowStockCount > 0 && (
            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] text-white">
              {metrics.lowStockCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("discounts")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors shrink-0",
            activeTab === "discounts" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          <Percent className="h-4 w-4" /> Discounts & Sales
          {flashSale.enabled && <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />}
        </button>

        <button
          onClick={() => setActiveTab("orders")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors shrink-0",
            activeTab === "orders" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          <ShoppingCart className="h-4 w-4" /> Orders ({orders.length})
        </button>

        <button
          onClick={() => setActiveTab("wholesale")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors shrink-0",
            activeTab === "wholesale" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          <TrendingUp className="h-4 w-4" /> Wholesale Tiers
        </button>

        <button
          onClick={() => setActiveTab("settings")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors shrink-0",
            activeTab === "settings" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
          )}
        >
          <Settings className="h-4 w-4" /> Factory Settings
        </button>
      </div>

      {/* ============================================================ */}
      {/* TAB 1: PRODUCTS & PHOTOS                                      */}
      {/* ============================================================ */}
      {activeTab === "products" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setCatalogFilter("All")}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider",
                  catalogFilter === "All" ? "bg-primary text-primary-foreground" : "border border-border bg-surface text-muted-foreground"
                )}
              >
                All ({productList.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCatalogFilter(cat)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider",
                    catalogFilter === cat ? "bg-primary text-primary-foreground" : "border border-border bg-surface text-muted-foreground"
                  )}
                >
                  {cat}
                </button>
              ))}
              <button
                onClick={() => setCatalogFilter("On Sale")}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider",
                  catalogFilter === "On Sale" ? "bg-rose-600 text-white" : "border border-border bg-surface text-muted-foreground"
                )}
              >
                On Sale ({productList.filter((p) => p.onSale).length})
              </button>
            </div>

            <button
              onClick={() => {
                setEditingGarment(null);
                setIsModalOpen(true);
              }}
              className="flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-primary-foreground shadow-lg hover:opacity-90"
            >
              <Plus className="h-4 w-4" /> Add Blank Garment
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/40 uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3.5 pl-4 pr-2">Garment Style</th>
                    <th className="px-3 py-3.5">Category</th>
                    <th className="px-3 py-3.5">Fabric & Fit</th>
                    <th className="px-3 py-3.5">Sample / Bulk</th>
                    <th className="px-3 py-3.5">Factory Stock</th>
                    <th className="py-3.5 pl-2 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredProducts.map((p) => {
                    const hasCover = p.images && p.images.length > 0;
                    return (
                      <tr key={p.id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3 pl-4 pr-2">
                          <div className="flex items-center gap-3">
                            <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-xl border border-border bg-background">
                              {hasCover ? (
                                <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                                  No Img
                                </div>
                              )}
                              {hasCover && p.images.length > 1 && (
                                <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[8px] font-bold text-white">
                                  +{p.images.length - 1}
                                </span>
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-foreground flex items-center gap-2">
                                {p.name}
                                {p.onSale && (
                                  <span className="rounded bg-rose-500/10 text-rose-600 px-1.5 py-0.5 text-[9px] font-bold">
                                    SALE
                                  </span>
                                )}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                {p.sizes.join(", ")} {p.tearAwayTag ? "• Tear-Away Tag" : ""}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3 text-muted-foreground font-medium">{p.category}</td>

                        <td className="px-3 py-3 text-[11px]">
                          <p className="text-foreground font-medium">{p.gsm || "Standard GSM"}</p>
                          <p className="text-muted-foreground text-[10px]">{p.fit || "Standard Fit"}</p>
                        </td>

                        <td className="px-3 py-3 font-mono">
                          {p.onSale ? (
                            <div>
                              <span className="font-bold text-rose-600">{formatPrice(p.salePrice || p.price)}</span>
                              <span className="ml-1 text-[10px] text-muted-foreground line-through">
                                {formatPrice(p.price)}
                              </span>
                            </div>
                          ) : (
                            <p className="font-bold">{formatPrice(p.price)}</p>
                          )}
                          <p className="text-[10px] text-muted-foreground">
                            Bulk: {formatPrice(p.bulkPrice || Math.round(p.price * 0.85))}
                          </p>
                        </td>

                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "font-mono font-bold",
                                (p.stock || 0) <= 15 ? "text-rose-600" : "text-foreground"
                              )}
                            >
                              {p.stock ?? 0}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleAdjustStock(p.id, -5)}
                                className="h-6 w-6 rounded border border-border bg-background text-[11px] font-bold hover:bg-muted"
                                title="-5 units"
                              >
                                -
                              </button>
                              <button
                                onClick={() => handleAdjustStock(p.id, 5)}
                                className="h-6 w-6 rounded border border-border bg-background text-[11px] font-bold hover:bg-muted"
                                title="+5 units"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 pl-2 pr-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => {
                                setEditingGarment(p);
                                setIsModalOpen(true);
                              }}
                              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                              title="Edit style"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDuplicateProduct(p)}
                              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                              title="Duplicate style"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                              title="Delete style"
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
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: INVENTORY MATRIX                                      */}
      {/* ============================================================ */}
      {activeTab === "inventory" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search style name..."
                value={inventorySearch}
                onChange={(e) => setInventorySearch(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-3 text-xs outline-none focus:border-foreground"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleBatchRestock(25)}
                className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-muted"
              >
                +25 All Styles
              </button>
              <button
                onClick={() => handleBatchRestock(50)}
                className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-muted"
              >
                +50 All Styles
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/40 uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3 pl-4 pr-2">Garment Style</th>
                    <th className="px-3 py-3">Category</th>
                    <th className="px-3 py-3">Sizes Offered</th>
                    <th className="px-3 py-3">Current Total Stock</th>
                    <th className="py-3 pl-2 pr-4 text-right">Quick Set Exact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredInventory.map((p) => {
                    const isLow = (p.stock || 0) <= 15;
                    return (
                      <tr key={p.id} className="hover:bg-muted/20">
                        <td className="py-3 pl-4 pr-2 font-semibold text-foreground">{p.name}</td>
                        <td className="px-3 py-3 text-muted-foreground">{p.category}</td>
                        <td className="px-3 py-3 font-mono text-[11px]">{p.sizes.join(" • ")}</td>
                        <td className="px-3 py-3 font-mono">
                          <span className={cn("font-bold text-sm", isLow ? "text-rose-600" : "text-foreground")}>
                            {p.stock ?? 0} units
                          </span>
                          {isLow && (
                            <span className="ml-2 rounded bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-bold text-rose-600">
                              Low Stock
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-2 pr-4 text-right">
                          <input
                            type="number"
                            min="0"
                            defaultValue={p.stock || 0}
                            onBlur={(e) => handleSetStock(p.id, Number(e.target.value))}
                            className="w-20 rounded-lg border border-border bg-background p-1.5 text-center font-mono text-xs font-bold outline-none focus:border-foreground"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: DISCOUNTS & SALES                                     */}
      {/* ============================================================ */}
      {activeTab === "discounts" && (
        <div className="mt-6 space-y-6">
          {/* Flash Sale Banner */}
          <div className="rounded-3xl border border-border bg-surface p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-rose-500" />
                  <h2 className="font-display text-base font-bold uppercase tracking-wide">Storewide Flash Sale</h2>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Displays an announcement banner and applies an automatic discount across the website.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="flash-toggle"
                  checked={flashSale.enabled}
                  onChange={(e) => persistFlashSale({ ...flashSale, enabled: e.target.checked })}
                  className="h-5 w-5 rounded accent-primary cursor-pointer"
                />
                <label htmlFor="flash-toggle" className="text-xs font-bold uppercase tracking-wider cursor-pointer">
                  {flashSale.enabled ? "ACTIVE" : "PAUSED"}
                </label>
              </div>
            </div>

            {flashSale.enabled && (
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Sale Title</label>
                  <input
                    type="text"
                    value={flashSale.title}
                    onChange={(e) => persistFlashSale({ ...flashSale, title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Discount %</label>
                  <input
                    type="number"
                    value={flashSale.discountPercent}
                    onChange={(e) => persistFlashSale({ ...flashSale, discountPercent: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Badge Text</label>
                  <input
                    type="text"
                    value={flashSale.badgeText}
                    onChange={(e) => persistFlashSale({ ...flashSale, badgeText: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-2.5 text-xs font-bold"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Coupons Table */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold uppercase tracking-wide">Coupon Codes</h2>
                <p className="text-xs text-muted-foreground">Discount promo codes for checkout orders</p>
              </div>
              <button
                onClick={() => setShowAddCouponModal(true)}
                className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold uppercase tracking-wider text-primary-foreground"
              >
                <Plus className="h-4 w-4" /> Create Coupon
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-surface">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/40 uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3 pl-4 pr-2">Code</th>
                    <th className="px-3 py-3">Discount</th>
                    <th className="px-3 py-3">Min Order</th>
                    <th className="px-3 py-3">Usage</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="py-3 pl-2 pr-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {coupons.map((c) => (
                    <tr key={c.id} className="hover:bg-muted/20">
                      <td className="py-3 pl-4 pr-2 font-mono font-bold text-foreground">{c.code}</td>
                      <td className="px-3 py-3 font-semibold">
                        {c.type === "percent" ? `${c.value}% OFF` : `R${c.value} OFF`}
                      </td>
                      <td className="px-3 py-3 font-mono text-muted-foreground">R{c.minOrder}</td>
                      <td className="px-3 py-3 text-muted-foreground">{c.usageCount} times</td>
                      <td className="px-3 py-3">
                        <button
                          onClick={() => handleToggleCoupon(c.id)}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                            c.active ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"
                          )}
                        >
                          {c.active ? "Active" : "Paused"}
                        </button>
                      </td>
                      <td className="py-3 pl-2 pr-4 text-right">
                        <button
                          onClick={() => handleDeleteCoupon(c.id, c.code)}
                          className="rounded p-1 text-muted-foreground hover:text-rose-500"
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
      {/* TAB 4: ORDERS & PACKING SLIPS                                */}
      {/* ============================================================ */}
      {activeTab === "orders" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search orders, customers, waybills..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-3 text-xs outline-none focus:border-foreground"
              />
            </div>

            <div className="flex items-center gap-2">
              {["All", "Paid", "Pending", "In Production", "Dispatched"].map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wider",
                    statusFilter === status ? "bg-primary text-primary-foreground" : "border border-border bg-surface text-muted-foreground"
                  )}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center">
              <ShoppingCart className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-3 text-sm font-semibold">No orders found</p>
              <p className="mt-1 text-xs text-muted-foreground">Orders placed through checkout will be tracked here.</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-border bg-surface">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/40 uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3 pl-4 pr-2">Reference</th>
                    <th className="px-3 py-3">Customer</th>
                    <th className="px-3 py-3">Items</th>
                    <th className="px-3 py-3">Total</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="py-3 pl-2 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-muted/20">
                      <td className="py-3 pl-4 pr-2 font-mono font-bold text-foreground">{o.reference}</td>
                      <td className="px-3 py-3 font-medium">
                        <p>{o.customerName}</p>
                        <p className="text-[10px] text-muted-foreground">{o.phone}</p>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {o.items.reduce((acc, i) => acc + i.qty, 0)} units
                      </td>
                      <td className="px-3 py-3 font-mono font-bold">{formatPrice(o.total)}</td>
                      <td className="px-3 py-3">
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-bold uppercase">
                          {o.status}
                        </span>
                      </td>
                      <td className="py-3 pl-2 pr-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => sendWhatsAppUpdate(o)}
                            className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                            title="WhatsApp Customer"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setViewingOrder(o)}
                            className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                            title="Packing Slip"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 5: WHOLESALE TIERS                                       */}
      {/* ============================================================ */}
      {activeTab === "wholesale" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-3xl border border-border bg-surface p-6">
            <h2 className="font-display text-base font-bold uppercase tracking-wide">Factory Bulk Discount Structure</h2>
            <p className="mt-1 text-xs text-muted-foreground">Automatic tiered price breaks applied during checkout</p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-background p-5">
                <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase">Tier 1 • Sample</span>
                <p className="mt-3 text-lg font-bold">1 – 9 Units</p>
                <p className="mt-1 text-xs text-muted-foreground">Full sample price per garment. Ideal for fit testing & prototyping.</p>
              </div>

              <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
                <span className="rounded-full bg-primary/20 px-2.5 py-1 text-[10px] font-bold uppercase text-primary">
                  Tier 2 • Brand Starter
                </span>
                <p className="mt-3 text-lg font-bold">10 – 49 Units</p>
                <p className="mt-1 text-xs font-semibold text-emerald-600">10% Off Entire Order</p>
                <p className="mt-1 text-xs text-muted-foreground">For clothing brand drop runs and boutique collections.</p>
              </div>

              <div className="rounded-2xl border border-border bg-background p-5">
                <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase">Tier 3 • Full Factory Run</span>
                <p className="mt-3 text-lg font-bold">50+ Units</p>
                <p className="mt-1 text-xs font-semibold text-emerald-600">20% Off Entire Order</p>
                <p className="mt-1 text-xs text-muted-foreground">Production run pricing with priority factory queue scheduling.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 6: FACTORY SETTINGS                                      */}
      {/* ============================================================ */}
      {activeTab === "settings" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-3xl border border-border bg-surface p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-bold uppercase tracking-wide">Manufacturer Identity</h2>
              <p className="mt-1 text-xs text-muted-foreground">Business details displayed across invoices and contacts</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Factory Name</label>
                <p className="mt-1 font-bold text-foreground">{BRAND_NAME}</p>
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Physical Dispatch Address</label>
                <p className="mt-1 font-bold text-foreground">{BRAND_ADDRESS}</p>
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">WhatsApp Dispatch Line</label>
                <p className="mt-1 font-bold text-foreground">{WHATSAPP}</p>
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Security PIN</label>
                <p className="mt-1 font-bold font-mono text-foreground">{ADMIN_PIN}</p>
              </div>
            </div>

            <div className="border-t border-border pt-5">
              <button
                onClick={() => {
                  if (confirm("Reset custom blanks and restore original factory defaults?")) {
                    localStorage.removeItem("urbanate_custom_products");
                    window.location.reload();
                  }
                }}
                className="rounded-xl border border-destructive/30 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors"
              >
                Reset Custom Products To Factory Defaults
              </button>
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
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 font-mono font-bold uppercase outline-none focus:border-foreground"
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
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Discount Amount</label>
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
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Minimum Order Value (ZAR)</label>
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
                  className="rounded-xl bg-primary px-5 py-2.5 font-semibold text-primary-foreground uppercase tracking-wider"
                >
                  Create Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: PACKING SLIP VIEWER                                   */}
      {/* ============================================================ */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-surface p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="font-display text-base font-bold uppercase tracking-tight">Packing Slip</h2>
                <p className="font-mono text-xs text-muted-foreground">#{viewingOrder.reference}</p>
              </div>
              <button onClick={() => setViewingOrder(null)} className="rounded-lg p-1 text-muted-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-background p-3 space-y-1">
                <p className="font-bold text-foreground">{viewingOrder.customerName}</p>
                <p className="text-muted-foreground">{viewingOrder.phone} • {viewingOrder.email}</p>
                <p className="text-muted-foreground">{viewingOrder.address}</p>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Garments to Pack:</p>
                {viewingOrder.items.map((it, i) => (
                  <div key={i} className="flex items-center justify-between border-b border-border pb-1.5 font-medium">
                    <span>
                      {it.qty}x {it.name} ({it.size}{it.color ? `, ${it.color}` : ""})
                    </span>
                    <span className="font-mono">{formatPrice(it.price * it.qty)}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 font-bold text-sm">
                <span>Total Amount:</span>
                <span className="font-mono">{formatPrice(viewingOrder.total)}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold uppercase tracking-wider text-primary-foreground"
              >
                <Printer className="h-4 w-4" /> Print Slip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ================================================================
// REUSABLE GARMENT FORM MODAL (ADD & EDIT) — now with colorways
// ================================================================
interface GarmentModalProps {
  initialGarment: BlankGarment | null;
  onClose: () => void;
  onSave: (garment: BlankGarment) => void;
}

function GarmentModal({ initialGarment, onClose, onSave }: GarmentModalProps) {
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
    initialGarment?.description || "Premium blank garment engineered for brand labels, screen printing, and embroidery."
  );

  // Active color variants on this blank style
  const [colorVariants, setColorVariants] = useState<ColorVariant[]>(() => {
    if (initialGarment?.colorVariants && initialGarment.colorVariants.length > 0) {
      return initialGarment.colorVariants;
    }
    return DEFAULT_BLANK_COLORS;
  });

  // Flat fallback image list — only used if no colorway ends up with a photo
  const [images, setImages] = useState<string[]>(initialGarment?.images || []);
  const [onSale, setOnSale] = useState(initialGarment?.onSale || false);
  const [salePrice, setSalePrice] = useState(initialGarment?.salePrice || 390);

  // Toggle a color from the curated palette
  const toggleColorVariant = (paletteColor: ColorVariant) => {
    setColorVariants((prev) => {
      const exists = prev.some((c) => c.name.toLowerCase() === paletteColor.name.toLowerCase());
      if (exists) {
        if (prev.length === 1) return prev; // Keep at least one color
        return prev.filter((c) => c.name.toLowerCase() !== paletteColor.name.toLowerCase());
      }
      return [...prev, paletteColor];
    });
  };

  // Upload or replace photo for a specific colorway
  const handleColorImageFile = async (colorName: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const compressed = await compressImageFile(file);
    if (!compressed) return;

    setColorVariants((prev) =>
      prev.map((c) => (c.name === colorName ? { ...c, image: compressed } : c))
    );

    // Also register inside the fallback images array
    setImages((prev) => (prev.includes(compressed) ? prev : [compressed, ...prev]));
    e.target.value = "";
  };

  const removeColorImage = (colorName: string) => {
    setColorVariants((prev) =>
      prev.map((c) => (c.name === colorName ? { ...c, image: undefined } : c))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const slug = initialGarment?.slug
      ? initialGarment.slug
      : `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Collect photos from color variants; fall back to the plain images array
    const allImages = colorVariants
      .map((c) => c.image)
      .filter((img): img is string => Boolean(img));

    const finalImages = allImages.length > 0 ? allImages : images;

    const garment: BlankGarment = {
      id: initialGarment?.id || `urb-blank-${Date.now()}`,
      slug,
      name,
      category,
      price: Number(price),
      bulkPrice: Number(bulkPrice),
      stock: Number(stock),
      gsm,
      fabric,
      fit,
      printMethods,
      tearAwayTag,
      sizes,
      description,
      colorVariants,
      images: finalImages,
      createdAt: initialGarment?.createdAt || Date.now(),
      sold: initialGarment?.sold || 0,
      badge: initialGarment?.badge || "New",
      onSale,
      salePrice: onSale ? Number(salePrice) : undefined,
    };

    onSave(garment);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-3 sm:p-6 backdrop-blur-sm">
      <div className="my-auto flex max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-4rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-border bg-surface shadow-2xl">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-5 py-4 shrink-0">
          <div>
            <h2 className="font-display text-lg font-bold uppercase tracking-tight">
              {initialGarment ? "Edit Blank Garment" : "Add Blank Garment"}
            </h2>
            <p className="text-[11px] text-muted-foreground">Technical blanks specs, colorways & photos</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="garment-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Title & Category */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Garment Title *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. 240GSM Heavyweight Blank Tee"
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-medium outline-none focus:border-foreground"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as (typeof categories)[number])}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-medium outline-none focus:border-foreground"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pricing & Total Stock */}
          <div className="grid gap-4 grid-cols-3">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Sample Price (R)
              </label>
              <input
                type="number"
                min={0}
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-foreground"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Bulk Price (R)
              </label>
              <input
                type="number"
                min={0}
                value={bulkPrice}
                onChange={(e) => setBulkPrice(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-foreground"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Factory Stock
              </label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-foreground"
              />
            </div>
          </div>

          {/* Sale Toggle & Price */}
          <div className="rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-foreground">Put on Sale / Clearance</label>
                <p className="text-[11px] text-muted-foreground">Displays a SALE badge and crossed-out regular price</p>
              </div>
              <input
                type="checkbox"
                checked={onSale}
                onChange={(e) => setOnSale(e.target.checked)}
                className="h-4 w-4 rounded accent-primary cursor-pointer"
              />
            </div>

            {onSale && (
              <div className="mt-3">
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Sale Price (ZAR)</label>
                <input
                  type="number"
                  value={salePrice}
                  onChange={(e) => setSalePrice(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-3 text-xs font-bold outline-none focus:border-foreground"
                />
              </div>
            )}
          </div>

          {/* COLORWAYS & COLOR PHOTOS */}
          <div className="rounded-2xl border border-border bg-background/50 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Colorways & Color Photos
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Select available colors and attach the exact photo for each colorway.
                </p>
              </div>
              <span className="text-[10px] font-bold text-muted-foreground">
                {colorVariants.length} Active
              </span>
            </div>

            {/* Quick Color Palette Selector */}
            <div className="mt-4">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-2">
                Click to toggle colorways for this style:
              </p>
              <div className="flex flex-wrap gap-2">
                {BLANK_COLOR_PALETTE.map((p) => {
                  const isActive = colorVariants.some(
                    (c) => c.name.toLowerCase() === p.name.toLowerCase()
                  );
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => toggleColorVariant(p)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
                        isActive
                          ? "border-foreground bg-foreground text-background shadow-sm"
                          : "border-border bg-surface text-muted-foreground hover:border-foreground/50"
                      )}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/20"
                        style={{ backgroundColor: p.hex }}
                      />
                      <span>{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Attached Photo for Each Active Color */}
            <div className="mt-5 space-y-3">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                Attach Photo for Each Colorway:
              </p>

              {colorVariants.map((c) => (
                <div
                  key={c.name}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-6 w-6 shrink-0 rounded-full border border-border"
                      style={{ backgroundColor: c.hex }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{c.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {c.image ? "Photo linked" : "No photo (showing garment silhouette)"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {c.image ? (
                      <>
                        <img
                          src={c.image}
                          alt={c.name}
                          className="h-9 w-9 rounded-lg object-cover border border-border"
                        />
                        <button
                          type="button"
                          onClick={() => removeColorImage(c.name)}
                          className="rounded-lg p-1.5 text-xs text-destructive hover:bg-destructive/10"
                          title="Remove photo"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-foreground transition-colors">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload Photo</span>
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

          {/* Sizes */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Available Blank Sizes
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_SIZES.map((sz) => {
                const active = sizes.includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setSizes((prev) =>
                        active ? prev.filter((s) => s !== sz) : [...prev, sz]
                      );
                    }}
                    className={cn(
                      "h-9 px-3 rounded-lg border text-xs font-semibold transition-colors",
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-muted-foreground hover:border-foreground"
                    )}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manufacturing Specs */}
          <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-foreground">Manufacturing & Brand Specs</p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Fabric Weight / GSM</label>
                <input
                  type="text"
                  value={gsm}
                  onChange={(e) => setGsm(e.target.value)}
                  placeholder="e.g. 240 GSM Heavyweight"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Fabric Composition</label>
                <input
                  type="text"
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  placeholder="e.g. 100% Combed Cotton"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Garment Silhouette / Fit</label>
                <input
                  type="text"
                  value={fit}
                  onChange={(e) => setFit(e.target.value)}
                  placeholder="e.g. Boxy / Drop-Shoulder"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Printing Suitability</label>
                <input
                  type="text"
                  value={printMethods}
                  onChange={(e) => setPrintMethods(e.target.value)}
                  placeholder="e.g. Screen Print, DTG, Puff"
                  className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 pt-1 text-xs text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={tearAwayTag}
                onChange={(e) => setTearAwayTag(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              <span>Tear-Away Neck Tag (Easy brand relabeling)</span>
            </label>
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Manufacturer Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 text-xs font-medium outline-none focus:border-foreground"
            />
          </div>
        </form>

        {/* Sticky Footer */}
        <div className="sticky bottom-0 z-10 flex items-center justify-end gap-3 border-t border-border bg-surface px-5 py-4 shrink-0">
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
            className="flex items-center gap-2 rounded-xl bg-foreground px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-background hover:opacity-90 shadow-lift"
          >
            <CheckCircle className="h-4 w-4" /> Save & Publish Garment
          </button>
        </div>
      </div>
    </div>
  );
}






