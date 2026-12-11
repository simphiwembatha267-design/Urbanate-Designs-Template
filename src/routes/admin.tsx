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

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Manufacturer Admin Portal — Urbanate Designs" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminDashboard,
});

// Default security PIN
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

export function AdminDashboard() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [tab, setTab] = useState<"products" | "inventory" | "discounts" | "orders" | "wholesale" | "settings">("products");

  // Orders State
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [selectedOrderForPrint, setSelectedOrderForPrint] = useState<StoredOrder | null>(null);

  // Products & Manufacturer Catalog
  const [productList, setProductList] = useState<BlankGarment[]>(defaultProducts as BlankGarment[]);
  const [editingProduct, setEditingProduct] = useState<BlankGarment | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [catalogFilter, setCatalogFilter] = useState<string>("All");

  // Sales & Discounts State
  const [coupons, setCoupons] = useState<Coupon[]>(DEFAULT_COUPONS);
  const [flashSale, setFlashSale] = useState<FlashSale>(DEFAULT_FLASH_SALE);
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    type: "percent" as "percent" | "fixed",
    value: 10,
    minOrder: 500,
  });

  // Inventory Filter & Matrix State
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryFilter, setInventoryFilter] = useState<"all" | "low" | "out">("all");

  // Image Upload Inputs
  const [imageUrlInput, setImageUrlInput] = useState("");
  const addFileInputRef = useRef<HTMLInputElement | null>(null);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // New Blank Form State
  const [newProduct, setNewProduct] = useState({
    name: "",
    category: "T-Shirts" as (typeof categories)[number],
    price: 450,
    bulkPrice: 380,
    stock: 50,
    gsm: "240 GSM Heavyweight",
    fabric: "100% Combed Ringspun Cotton",
    fit: "Boxy / Drop-Shoulder",
    tearAwayTag: true,
    printMethods: "Screen Print, DTG, Puff Print, Embroidery",
    sizes: ["S", "M", "L", "XL", "2XL"],
    description: "Premium blank garment engineered for brand labels, screen printing, and embroidery.",
    images: [] as string[],
    onSale: false,
    salePrice: 390,
  });

  // Check Session Auth on Mount
  useEffect(() => {
    const isAuth = sessionStorage.getItem("urbanate_admin_auth");
    if (isAuth === "true") setAuthenticated(true);

    // Load persisted orders
    try {
      const savedOrders = localStorage.getItem("urbanate_orders");
      if (savedOrders) setOrders(JSON.parse(savedOrders));
    } catch (e) {
      console.error(e);
    }

    // Load persisted custom products & modifications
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

    // Load persisted coupons
    try {
      const savedCoupons = localStorage.getItem("urbanate_coupons");
      if (savedCoupons) setCoupons(JSON.parse(savedCoupons));
    } catch (e) {
      console.error(e);
    }

    // Load persisted flash sale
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

  // Sync Products to LocalStorage
  const persistProducts = (updated: BlankGarment[]) => {
    setProductList(updated);
    try {
      localStorage.setItem("urbanate_custom_products", JSON.stringify(updated));
    } catch (e) {
      console.error("Storage limit reached for photos:", e);
      showToast("Warning: Storage limit near. Consider using image URLs.");
    }
  };

  // Sync Coupons to LocalStorage
  const persistCoupons = (updated: Coupon[]) => {
    setCoupons(updated);
    try {
      localStorage.setItem("urbanate_coupons", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  // Sync Flash Sale to LocalStorage
  const persistFlashSale = (updated: FlashSale) => {
    setFlashSale(updated);
    try {
      localStorage.setItem("urbanate_flash_sale", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  // Image Upload / Add Logic
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, isEditing = false) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          const imgUrl = reader.result;
          if (isEditing && editingProduct) {
            setEditingProduct((prev) =>
              prev ? { ...prev, images: [...(prev.images || []), imgUrl] } : null
            );
          } else {
            setNewProduct((prev) => ({
              ...prev,
              images: [...prev.images, imgUrl],
            }));
          }
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const addImageUrl = (isEditing = false) => {
    if (!imageUrlInput.trim()) return;
    if (isEditing && editingProduct) {
      setEditingProduct({
        ...editingProduct,
        images: [...(editingProduct.images || []), imageUrlInput.trim()],
      });
    } else {
      setNewProduct((prev) => ({
        ...prev,
        images: [...prev.images, imageUrlInput.trim()],
      }));
    }
    setImageUrlInput("");
  };

  const removeImage = (idxToRemove: number, isEditing = false) => {
    if (isEditing && editingProduct) {
      const updated = editingProduct.images.filter((_, i) => i !== idxToRemove);
      setEditingProduct({ ...editingProduct, images: updated });
    } else {
      const updated = newProduct.images.filter((_, i) => i !== idxToRemove);
      setNewProduct({ ...newProduct, images: updated });
    }
  };

  const setPrimaryImage = (idxToPrimary: number, isEditing = false) => {
    if (isEditing && editingProduct) {
      const target = editingProduct.images[idxToPrimary];
      if (!target) return;
      const filtered = editingProduct.images.filter((_, i) => i !== idxToPrimary);
      setEditingProduct({ ...editingProduct, images: [target, ...filtered] });
    } else {
      const target = newProduct.images[idxToPrimary];
      if (!target) return;
      const filtered = newProduct.images.filter((_, i) => i !== idxToPrimary);
      setNewProduct({ ...newProduct, images: [target, ...filtered] });
    }
  };

  // Add Product
  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name.trim()) return;

    const slug = newProduct.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const garment: BlankGarment = {
      id: `urb-blank-${Date.now()}`,
      slug: `${slug}-${Math.floor(1000 + Math.random() * 9000)}`,
      name: newProduct.name,
      category: newProduct.category,
      price: Number(newProduct.price),
      bulkPrice: Number(newProduct.bulkPrice),
      stock: Number(newProduct.stock),
      gsm: newProduct.gsm,
      fabric: newProduct.fabric,
      fit: newProduct.fit,
      tearAwayTag: newProduct.tearAwayTag,
      printMethods: newProduct.printMethods,
      sizes: newProduct.sizes,
      description: newProduct.description,
      images: newProduct.images,
      createdAt: Date.now(),
      sold: 0,
      badge: "New",
      onSale: newProduct.onSale,
      salePrice: newProduct.onSale ? Number(newProduct.salePrice) : undefined,
    };

    const updated = [garment, ...productList];
    persistProducts(updated);
    setShowAddModal(false);
    showToast(`Added style: ${garment.name}`);

    // Reset Form
    setNewProduct({
      name: "",
      category: "T-Shirts",
      price: 450,
      bulkPrice: 380,
      stock: 50,
      gsm: "240 GSM Heavyweight",
      fabric: "100% Combed Ringspun Cotton",
      fit: "Boxy / Drop-Shoulder",
      tearAwayTag: true,
      printMethods: "Screen Print, DTG, Puff Print, Embroidery",
      sizes: ["S", "M", "L", "XL", "2XL"],
      description: "Premium blank garment engineered for brand labels, screen printing, and embroidery.",
      images: [],
      onSale: false,
      salePrice: 390,
    });
  };

  // Update Product
  const handleUpdateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const updated = productList.map((p) => (p.id === editingProduct.id ? editingProduct : p));
    persistProducts(updated);
    setEditingProduct(null);
    showToast(`Updated style: ${editingProduct.name}`);
  };

  // Delete Product
  const handleDeleteProduct = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete "${name}" from your factory catalog?`)) {
      const updated = productList.filter((p) => p.id !== id);
      persistProducts(updated);
      showToast(`Deleted style: ${name}`);
    }
  };

  // Duplicate Product
  const handleDuplicateProduct = (item: BlankGarment) => {
    const dup: BlankGarment = {
      ...item,
      id: `urb-blank-${Date.now()}`,
      slug: `${item.slug}-copy-${Math.floor(100 + Math.random() * 900)}`,
      name: `${item.name} (Copy)`,
      createdAt: Date.now(),
      sold: 0,
    };
    persistProducts([dup, ...productList]);
    showToast(`Duplicated ${item.name}`);
  };

  // Adjust Stock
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

  // Set Exact Stock
  const handleSetStock = (id: string, exact: number) => {
    const updated = productList.map((p) => {
      if (p.id === id) {
        return { ...p, stock: Math.max(0, exact) };
      }
      return p;
    });
    persistProducts(updated);
  };

  // Coupon Handlers
  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;

    const coupon: Coupon = {
      id: `coup-${Date.now()}`,
      code: newCoupon.code.toUpperCase().trim(),
      type: newCoupon.type,
      value: Number(newCoupon.value),
      minOrder: Number(newCoupon.minOrder),
      active: true,
      usageCount: 0,
      createdAt: new Date().toISOString().split("T")[0] || "",
    };

    const updated = [coupon, ...coupons];
    persistCoupons(updated);
    setShowAddCouponModal(false);
    setNewCoupon({ code: "", type: "percent", value: 10, minOrder: 500 });
    showToast(`Created discount code: ${coupon.code}`);
  };

  const handleToggleCoupon = (id: string) => {
    const updated = coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c));
    persistCoupons(updated);
  };

  const handleDeleteCoupon = (id: string, code: string) => {
    if (confirm(`Delete coupon code "${code}"?`)) {
      const updated = coupons.filter((c) => c.id !== id);
      persistCoupons(updated);
      showToast(`Removed coupon: ${code}`);
    }
  };

  // Batch Restock
  const handleBatchRestock = (amount: number) => {
    if (confirm(`Add +${amount} units to ALL active blank garments?`)) {
      const updated = productList.map((p) => ({ ...p, stock: (p.stock || 0) + amount }));
      persistProducts(updated);
      showToast(`Added +${amount} stock to all garments`);
    }
  };

  // Orders Filtered
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesSearch =
        o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.reference.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "All" || o.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchQuery, statusFilter]);

  // Catalog Filtered
  const filteredProducts = useMemo(() => {
    return productList.filter((p) => {
      if (catalogFilter === "All") return true;
      if (catalogFilter === "On Sale") return p.onSale;
      return p.category === catalogFilter;
    });
  }, [productList, catalogFilter]);

  // Inventory Filtered
  const filteredInventory = useMemo(() => {
    return productList.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(inventorySearch.toLowerCase()) ||
        p.category.toLowerCase().includes(inventorySearch.toLowerCase());
      if (!matchesSearch) return false;
      if (inventoryFilter === "low") return (p.stock || 0) > 0 && (p.stock || 0) <= 15;
      if (inventoryFilter === "out") return (p.stock || 0) === 0;
      return true;
    });
  }, [productList, inventorySearch, inventoryFilter]);

  // Metrics
  const metrics = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.status === "Paid" || o.status === "Delivered")
      .reduce((acc, o) => acc + o.total, 0);
    const inProduction = orders.filter((o) => o.status === "In Production" || o.status === "Paid").length;
    const lowStockCount = productList.filter((p) => (p.stock || 0) <= 15).length;
    const activeStyles = productList.length;
    const totalInventoryUnits = productList.reduce((acc, p) => acc + (p.stock || 0), 0);
    const activeCouponsCount = coupons.filter((c) => c.active).length;
    return { totalRevenue, inProduction, lowStockCount, activeStyles, totalInventoryUnits, activeCouponsCount };
  }, [orders, productList, coupons]);

  // WhatsApp Alert for Dispatch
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

  // If Not Authenticated, Show Lock Screen
  if (!authenticated) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-20">
        <div className="w-full max-w-sm rounded-3xl border border-border bg-surface p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-display text-xl font-bold uppercase tracking-tight">Urbanate Admin</h1>
          <p className="mt-1 text-xs text-muted-foreground">Apparel Blanks Fulfillment & Factory Portal</p>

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
              {pinError && <p className="mt-2 text-xs text-destructive">Incorrect factory PIN. Try 1234</p>}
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
    <div className="min-h-screen bg-background px-4 pb-28 pt-24 sm:px-6 sm:pt-28 md:px-10">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-foreground px-5 py-3 text-xs font-semibold text-background shadow-2xl animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-primary">
              Factory Portal
            </span>
            <span className="text-xs text-muted-foreground">Manufacturer OS</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-black uppercase tracking-tight sm:text-3xl">
            {BRAND_NAME} Admin
          </h1>
          <p className="text-xs text-muted-foreground">Blanks catalog, stock levels, sales & wholesale fulfillment</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/shop"
            className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            <Eye className="h-3.5 w-3.5" /> View Store
          </Link>
          <button
            onClick={handleLogout}
            className="rounded-full border border-border bg-surface px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            Lock Dashboard
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] uppercase tracking-wider font-semibold">Total Revenue</span>
            <DollarSign className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-lg font-bold sm:text-xl">{formatPrice(metrics.totalRevenue)}</p>
          <span className="text-[10px] text-muted-foreground">From paid blanks orders</span>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] uppercase tracking-wider font-semibold">In Production</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-display text-lg font-bold sm:text-xl">{metrics.inProduction}</p>
          <span className="text-[10px] text-amber-500">Orders pending dispatch</span>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] uppercase tracking-wider font-semibold">Active Blanks</span>
            <Package className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-lg font-bold sm:text-xl">{metrics.activeStyles}</p>
          <span className="text-[10px] text-muted-foreground">Catalog garment styles</span>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] uppercase tracking-wider font-semibold">Total Inventory</span>
            <Layers className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-lg font-bold sm:text-xl">{metrics.totalInventoryUnits}</p>
          <span className="text-[10px] text-muted-foreground">Total units in warehouse</span>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] uppercase tracking-wider font-semibold">Low Stock Alert</span>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </div>
          <p className="mt-2 font-display text-lg font-bold sm:text-xl">{metrics.lowStockCount}</p>
          <span className="text-[10px] text-destructive">Items under 15 units</span>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] uppercase tracking-wider font-semibold">Active Promos</span>
            <BadgePercent className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-display text-lg font-bold sm:text-xl">{metrics.activeCouponsCount}</p>
          <span className="text-[10px] text-emerald-500">{flashSale.enabled ? "Flash Sale LIVE" : "Coupons active"}</span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="mt-8 flex border-b border-border overflow-x-auto no-scrollbar gap-2 sm:gap-4">
        <button
          onClick={() => setTab("products")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 sm:px-4 py-3 text-xs uppercase tracking-wider whitespace-nowrap transition-colors",
            tab === "products" ? "border-foreground font-bold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Package className="h-4 w-4" /> Products & Photos ({productList.length})
        </button>

        <button
          onClick={() => setTab("inventory")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 sm:px-4 py-3 text-xs uppercase tracking-wider whitespace-nowrap transition-colors",
            tab === "inventory" ? "border-foreground font-bold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Layers className="h-4 w-4" /> Inventory Matrix
          {metrics.lowStockCount > 0 && (
            <span className="rounded-full bg-destructive/10 px-1.5 py-0.2 text-[10px] font-bold text-destructive">
              {metrics.lowStockCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setTab("discounts")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 sm:px-4 py-3 text-xs uppercase tracking-wider whitespace-nowrap transition-colors",
            tab === "discounts" ? "border-foreground font-bold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <BadgePercent className="h-4 w-4" /> Discounts & Sales
          {flashSale.enabled && (
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          )}
        </button>

        <button
          onClick={() => setTab("orders")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 sm:px-4 py-3 text-xs uppercase tracking-wider whitespace-nowrap transition-colors",
            tab === "orders" ? "border-foreground font-bold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <ShoppingCart className="h-4 w-4" /> Orders & Packing Slips ({orders.length})
        </button>

        <button
          onClick={() => setTab("wholesale")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 sm:px-4 py-3 text-xs uppercase tracking-wider whitespace-nowrap transition-colors",
            tab === "wholesale" ? "border-foreground font-bold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <TrendingUp className="h-4 w-4" /> Wholesale Tiers
        </button>

        <button
          onClick={() => setTab("settings")}
          className={cn(
            "flex items-center gap-2 border-b-2 px-3 sm:px-4 py-3 text-xs uppercase tracking-wider whitespace-nowrap transition-colors",
            tab === "settings" ? "border-foreground font-bold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Settings className="h-4 w-4" /> Factory Settings
        </button>
      </div>

      {/* ============================================================ */}
      {/* TAB 1: PRODUCTS & PHOTOS (MANUFACTURING CATALOG)              */}
      {/* ============================================================ */}
      {tab === "products" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Filter:</span>
              {["All", ...categories, "On Sale"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCatalogFilter(cat)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs uppercase tracking-wider transition-colors",
                    catalogFilter === cat
                      ? "bg-foreground text-background font-bold"
                      : "border border-border bg-surface text-muted-foreground hover:text-foreground"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs uppercase tracking-wider text-primary-foreground shadow-lg transition-transform active:scale-95"
            >
              <Plus className="h-4 w-4" /> Add Blank Garment
            </button>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-border bg-surface shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="py-4 pl-6 pr-3">Garment Photo</th>
                  <th className="px-3 py-4">Blank Style</th>
                  <th className="px-3 py-4">Specs & Relabeling</th>
                  <th className="px-3 py-4">Sample / Bulk Price</th>
                  <th className="px-3 py-4">Stock</th>
                  <th className="py-4 pl-3 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredProducts.map((p) => {
                  const hasPhoto = p.images && p.images.length > 0;
                  const isLow = (p.stock || 0) <= 15;
                  const isOut = (p.stock || 0) === 0;

                  return (
                    <tr key={p.id} className="hover:bg-muted/10 transition-colors">
                      {/* Photo Thumbnail */}
                      <td className="py-4 pl-6 pr-3">
                        <div className="relative h-14 w-12 overflow-hidden rounded-xl border border-border bg-background flex items-center justify-center">
                          {hasPhoto ? (
                            <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center justify-center text-muted-foreground p-1 text-center">
                              <ImageIcon className="h-4 w-4 opacity-40" />
                              <span className="text-[8px] mt-0.5">Silhouette</span>
                            </div>
                          )}
                          {hasPhoto && p.images.length > 1 && (
                            <span className="absolute bottom-0.5 right-0.5 rounded bg-background/90 px-1 text-[8px] font-bold">
                              +{p.images.length - 1}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Title & Category */}
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-foreground text-sm">{p.name}</p>
                          {p.onSale && (
                            <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-500">
                              Sale
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{p.category}</p>
                        <p className="text-[10px] text-muted-foreground/80 mt-1 font-mono">ID: {p.slug}</p>
                      </td>

                      {/* Specs */}
                      <td className="px-3 py-4">
                        <div className="space-y-1">
                          <span className="inline-block rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                            {p.gsm || "240 GSM"}
                          </span>
                          <p className="text-[11px] text-muted-foreground">{p.fit || "Standard Blanks Fit"}</p>
                          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                            <span>{p.sizes.join(" · ")}</span>
                            {p.tearAwayTag && (
                              <span className="rounded bg-emerald-500/10 px-1 text-[9px] text-emerald-600 font-semibold">
                                Tear-Away
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Pricing */}
                      <td className="px-3 py-4">
                        <div>
                          {p.onSale && p.salePrice ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-rose-600">{formatPrice(p.salePrice)}</span>
                              <span className="text-[10px] line-through text-muted-foreground">{formatPrice(p.price)}</span>
                            </div>
                          ) : (
                            <p className="font-bold text-foreground">{formatPrice(p.price)}</p>
                          )}
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            Bulk: <strong className="text-foreground">{formatPrice(p.bulkPrice || p.price * 0.85)}</strong>
                          </p>
                        </div>
                      </td>

                      {/* Stock */}
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleAdjustStock(p.id, -5)}
                            className="h-6 w-6 rounded border border-border text-center hover:bg-muted text-xs font-bold"
                            title="Decrease stock by 5"
                          >
                            -
                          </button>
                          <span
                            className={cn(
                              "font-mono font-bold text-xs min-w-8 text-center",
                              isOut ? "text-destructive" : isLow ? "text-amber-500" : "text-foreground"
                            )}
                          >
                            {p.stock || 0}
                          </span>
                          <button
                            onClick={() => handleAdjustStock(p.id, 5)}
                            className="h-6 w-6 rounded border border-border text-center hover:bg-muted text-xs font-bold"
                            title="Increase stock by 5"
                          >
                            +
                          </button>
                        </div>
                        {isOut ? (
                          <span className="text-[10px] text-destructive font-bold">Out of stock</span>
                        ) : isLow ? (
                          <span className="text-[10px] text-amber-500 font-semibold">Low stock</span>
                        ) : null}
                      </td>

                      {/* Actions */}
                      <td className="py-4 pl-3 pr-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setEditingProduct(p)}
                            className="rounded-lg border border-border bg-surface p-2 text-muted-foreground hover:text-foreground"
                            title="Edit blank & photos"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDuplicateProduct(p)}
                            className="rounded-lg border border-border bg-surface p-2 text-muted-foreground hover:text-foreground"
                            title="Duplicate style"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="rounded-lg border border-border bg-surface p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            title="Delete style"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
      {/* TAB 2: INVENTORY MATRIX & BULK STOCK CONTROLS                */}
      {/* ============================================================ */}
      {tab === "inventory" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search garments..."
                  value={inventorySearch}
                  onChange={(e) => setInventorySearch(e.target.value)}
                  className="w-full rounded-full border border-border bg-surface py-2 pl-9 pr-4 text-xs outline-none focus:border-foreground"
                />
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setInventoryFilter("all")}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs uppercase tracking-wider",
                    inventoryFilter === "all" ? "bg-foreground text-background font-bold" : "border border-border bg-surface text-muted-foreground"
                  )}
                >
                  All Items
                </button>
                <button
                  onClick={() => setInventoryFilter("low")}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs uppercase tracking-wider",
                    inventoryFilter === "low" ? "bg-amber-500 text-white font-bold" : "border border-border bg-surface text-muted-foreground"
                  )}
                >
                  Low Stock (&le;15)
                </button>
                <button
                  onClick={() => setInventoryFilter("out")}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs uppercase tracking-wider",
                    inventoryFilter === "out" ? "bg-destructive text-destructive-foreground font-bold" : "border border-border bg-surface text-muted-foreground"
                  )}
                >
                  Out of Stock
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleBatchRestock(25)}
                className="rounded-full border border-border bg-surface px-4 py-2 text-xs uppercase tracking-wider hover:bg-muted font-semibold"
              >
                +25 To All Garments
              </button>
              <button
                onClick={() => handleBatchRestock(50)}
                className="rounded-full bg-primary px-4 py-2 text-xs uppercase tracking-wider text-primary-foreground font-semibold"
              >
                +50 Restock Run
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-border bg-surface shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="py-4 pl-6 pr-3">Garment Style</th>
                  <th className="px-3 py-4">Category</th>
                  <th className="px-3 py-4">Total Stock</th>
                  <th className="px-3 py-4">Status</th>
                  <th className="px-3 py-4">Available Sizes</th>
                  <th className="py-4 pl-3 pr-6 text-right">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredInventory.map((item) => {
                  const stock = item.stock || 0;
                  const isOut = stock === 0;
                  const isLow = stock > 0 && stock <= 15;

                  return (
                    <tr key={item.id} className="hover:bg-muted/10">
                      <td className="py-4 pl-6 pr-3">
                        <p className="font-bold text-foreground text-sm">{item.name}</p>
                        <p className="text-[11px] text-muted-foreground">{item.gsm || "240 GSM"}</p>
                      </td>
                      <td className="px-3 py-4 text-muted-foreground">{item.category}</td>
                      <td className="px-3 py-4">
                        <span className="font-mono text-sm font-bold text-foreground">{stock} units</span>
                      </td>
                      <td className="px-3 py-4">
                        {isOut ? (
                          <span className="rounded-full bg-destructive/10 px-2.5 py-0.5 text-[10px] font-bold text-destructive">
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-500">
                            Low Stock
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600">
                            Healthy Stock
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex flex-wrap gap-1">
                          {item.sizes.map((sz) => (
                            <span key={sz} className="rounded border border-border px-1.5 py-0.5 text-[10px] font-mono">
                              {sz}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-4 pl-3 pr-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleAdjustStock(item.id, -10)}
                            className="rounded border border-border px-2 py-1 text-[11px] hover:bg-muted"
                          >
                            -10
                          </button>
                          <button
                            onClick={() => handleAdjustStock(item.id, -1)}
                            className="rounded border border-border px-2 py-1 text-[11px] hover:bg-muted"
                          >
                            -1
                          </button>
                          <button
                            onClick={() => handleAdjustStock(item.id, 1)}
                            className="rounded border border-border px-2 py-1 text-[11px] hover:bg-muted"
                          >
                            +1
                          </button>
                          <button
                            onClick={() => handleAdjustStock(item.id, 10)}
                            className="rounded border border-border px-2 py-1 text-[11px] hover:bg-muted"
                          >
                            +10
                          </button>
                          <button
                            onClick={() => {
                              const input = prompt(`Enter exact stock for "${item.name}":`, String(stock));
                              if (input !== null && !isNaN(Number(input))) {
                                handleSetStock(item.id, Number(input));
                              }
                            }}
                            className="rounded bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20"
                          >
                            Set Exact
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
      {/* TAB 3: DISCOUNTS & SALES (STOREWIDE SALE & PROMO CODES)      */}
      {/* ============================================================ */}
      {tab === "discounts" && (
        <div className="mt-6 space-y-8">
          {/* Section 1: Storewide Flash Sale / Promo Banner */}
          <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-6">
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl",
                    flashSale.enabled ? "bg-emerald-500/10 text-emerald-500" : "bg-muted text-muted-foreground"
                  )}
                >
                  <Flame className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold uppercase tracking-tight">Storewide Flash Sale</h2>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                        flashSale.enabled ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"
                      )}
                    >
                      {flashSale.enabled ? "Active Now" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Automatically applies a sitewide discount across all blank styles and displays a promotional announcement.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  const updated = { ...flashSale, enabled: !flashSale.enabled };
                  persistFlashSale(updated);
                  showToast(updated.enabled ? "Flash Sale is now ACTIVE!" : "Flash Sale deactivated.");
                }}
                className={cn(
                  "rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors",
                  flashSale.enabled
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-primary text-primary-foreground hover:bg-primary/90"
                )}
              >
                {flashSale.enabled ? "Disable Flash Sale" : "Enable Flash Sale"}
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Sale Campaign Title</label>
                <input
                  type="text"
                  value={flashSale.title}
                  onChange={(e) => {
                    const updated = { ...flashSale, title: e.target.value };
                    persistFlashSale(updated);
                  }}
                  placeholder="e.g. WINTER FACTORY SPECIAL"
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-semibold outline-none focus:border-foreground"
                />
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Discount Percentage (%)</label>
                <div className="relative mt-1">
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={flashSale.discountPercent}
                    onChange={(e) => {
                      const updated = { ...flashSale, discountPercent: Number(e.target.value) };
                      persistFlashSale(updated);
                    }}
                    className="w-full rounded-xl border border-border bg-background p-3 pr-8 text-xs font-semibold outline-none focus:border-foreground"
                  />
                  <Percent className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                </div>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Announcement Badge</label>
                <input
                  type="text"
                  value={flashSale.badgeText}
                  onChange={(e) => {
                    const updated = { ...flashSale, badgeText: e.target.value };
                    persistFlashSale(updated);
                  }}
                  placeholder="e.g. 15% OFF ALL BLANKS"
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-semibold outline-none focus:border-foreground"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Promo / Coupon Codes */}
          <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-6">
              <div>
                <h2 className="font-display text-lg font-bold uppercase tracking-tight">Coupons & Promo Codes</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Create discount codes for brand clients, sample orders, or repeat manufacturing runs.
                </p>
              </div>

              <button
                onClick={() => setShowAddCouponModal(true)}
                className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs uppercase tracking-wider text-primary-foreground shadow-md transition-transform active:scale-95"
              >
                <Plus className="h-4 w-4" /> Create Coupon Code
              </button>
            </div>

            <div className="mt-6 overflow-x-auto rounded-2xl border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3.5 pl-6 pr-3">Coupon Code</th>
                    <th className="px-3 py-3.5">Discount</th>
                    <th className="px-3 py-3.5">Min Order</th>
                    <th className="px-3 py-3.5">Usage Count</th>
                    <th className="px-3 py-3.5">Status</th>
                    <th className="py-3.5 pl-3 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {coupons.map((c) => (
                    <tr key={c.id} className="hover:bg-muted/10">
                      <td className="py-3.5 pl-6 pr-3">
                        <span className="font-mono font-bold text-sm tracking-wider bg-primary/10 text-primary px-2.5 py-1 rounded-lg">
                          {c.code}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 font-semibold text-foreground">
                        {c.type === "percent" ? `${c.value}% OFF` : `${formatPrice(c.value)} OFF`}
                      </td>
                      <td className="px-3 py-3.5 text-muted-foreground">
                        {c.minOrder > 0 ? formatPrice(c.minOrder) : "No minimum"}
                      </td>
                      <td className="px-3 py-3.5 font-mono text-muted-foreground">
                        {c.usageCount} times
                      </td>
                      <td className="px-3 py-3.5">
                        <button
                          onClick={() => handleToggleCoupon(c.id)}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase transition-colors",
                            c.active ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"
                          )}
                        >
                          {c.active ? "Active" : "Paused"}
                        </button>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right">
                        <button
                          onClick={() => handleDeleteCoupon(c.id, c.code)}
                          className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          title="Delete coupon"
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
      {tab === "orders" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search order ref, name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-full border border-border bg-surface py-2 pl-9 pr-4 text-xs outline-none focus:border-foreground"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto">
                {["All", "Paid", "Pending", "In Production", "Dispatched", "Delivered"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs uppercase tracking-wider whitespace-nowrap",
                      statusFilter === st ? "bg-foreground text-background font-bold" : "border border-border bg-surface text-muted-foreground"
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                if (orders.length === 0) {
                  alert("No orders to export yet.");
                  return;
                }
                const csvHeader = "Reference,Customer,Email,Phone,Total,Status,Date\n";
                const csvRows = orders
                  .map(
                    (o) =>
                      `"${o.reference}","${o.customerName}","${o.email}","${o.phone}","${o.total}","${o.status}","${o.createdAt}"`
                  )
                  .join("\n");
                const blob = new Blob([csvHeader + csvRows], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `urbanate-orders-${new Date().toISOString().split("T")[0]}.csv`;
                a.click();
              }}
              className="flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              <Download className="h-3.5 w-3.5" /> Export Orders CSV
            </button>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">
              <ShoppingCart className="mx-auto h-8 w-8 opacity-40" />
              <p className="mt-3 font-display text-sm font-bold uppercase tracking-wider">No Orders Found</p>
              <p className="mt-1 text-xs">Customer orders placed through your storefront checkout will automatically appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-border bg-surface shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-4 pl-6 pr-3">Order Ref</th>
                    <th className="px-3 py-4">Brand / Customer</th>
                    <th className="px-3 py-4">Items Breakdown</th>
                    <th className="px-3 py-4">Total Amount</th>
                    <th className="px-3 py-4">Fulfillment Status</th>
                    <th className="px-3 py-4">Courier / Waybill</th>
                    <th className="py-4 pl-3 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-muted/10">
                      <td className="py-4 pl-6 pr-3 font-mono font-bold text-foreground">{ord.reference}</td>
                      <td className="px-3 py-4">
                        <p className="font-bold text-foreground">{ord.customerName}</p>
                        <p className="text-[11px] text-muted-foreground">{ord.phone}</p>
                      </td>
                      <td className="px-3 py-4">
                        <div className="max-w-xs space-y-0.5">
                          {ord.items.map((it, i) => (
                            <p key={i} className="text-[11px] text-muted-foreground">
                              {it.qty}x {it.name} ({it.size} {it.color ? `/ ${it.color}` : ""})
                            </p>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-4 font-bold text-foreground">{formatPrice(ord.total)}</td>
                      <td className="px-3 py-4">
                        <select
                          value={ord.status}
                          onChange={(e) => {
                            const newStatus = e.target.value as StoredOrder["status"];
                            const updated = orders.map((o) => (o.id === ord.id ? { ...o, status: newStatus } : o));
                            setOrders(updated);
                            localStorage.setItem("urbanate_orders", JSON.stringify(updated));
                            showToast(`Updated #${ord.reference} to ${newStatus}`);
                          }}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase outline-none",
                            ord.status === "Paid" && "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
                            ord.status === "In Production" && "border-amber-500/30 bg-amber-500/10 text-amber-600",
                            ord.status === "Dispatched" && "border-blue-500/30 bg-blue-500/10 text-blue-600",
                            ord.status === "Delivered" && "border-purple-500/30 bg-purple-500/10 text-purple-600",
                            ord.status === "Pending" && "border-border bg-muted text-muted-foreground"
                          )}
                        >
                          <option value="Paid">Paid</option>
                          <option value="In Production">In Production</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Pending">Pending</option>
                        </select>
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            placeholder="Tracking #"
                            value={ord.trackingNumber || ""}
                            onChange={(e) => {
                              const tracking = e.target.value;
                              const updated = orders.map((o) => (o.id === ord.id ? { ...o, trackingNumber: tracking } : o));
                              setOrders(updated);
                              localStorage.setItem("urbanate_orders", JSON.stringify(updated));
                            }}
                            className="w-28 rounded border border-border bg-background px-2 py-1 text-[11px] outline-none"
                          />
                        </div>
                      </td>
                      <td className="py-4 pl-3 pr-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => sendWhatsAppUpdate(ord)}
                            className="rounded p-1.5 text-emerald-600 hover:bg-emerald-500/10"
                            title="Send WhatsApp Dispatch Notice"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setSelectedOrderForPrint(ord)}
                            className="rounded p-1.5 text-muted-foreground hover:text-foreground"
                            title="Print Packing Slip"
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
      {/* TAB 5: WHOLESALE VOLUME TIERS                                */}
      {/* ============================================================ */}
      {tab === "wholesale" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
            <h2 className="font-display text-lg font-bold uppercase tracking-tight">Bulk Manufacturing Tiers</h2>
            <p className="text-xs text-muted-foreground mt-1">
              Volume discounts apply automatically to blank garment orders based on total units in cart.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-background p-5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Tier 1: Sample Run</span>
                <p className="mt-1 font-display text-lg font-bold">1 – 9 Units</p>
                <p className="mt-2 text-xs font-semibold text-primary">Full Sample Retail Price</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Standard pricing for samples, fit-checks and brand reviews.</p>
              </div>

              <div className="rounded-2xl border border-border bg-background p-5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Tier 2: Brand Run</span>
                <p className="mt-1 font-display text-lg font-bold">10 – 49 Units</p>
                <p className="mt-2 text-xs font-semibold text-emerald-600">10% Off Catalog Price</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Ideal for first collection drops and indie streetwear labels.</p>
              </div>

              <div className="rounded-2xl border border-border bg-background p-5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Tier 3: Factory Bulk</span>
                <p className="mt-1 font-display text-lg font-bold">50+ Units</p>
                <p className="mt-2 text-xs font-semibold text-emerald-600">20% Off Catalog Price</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Wholesale volume pricing with custom production priority.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 6: FACTORY SETTINGS                                      */}
      {/* ============================================================ */}
      {tab === "settings" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-tight">Factory Information</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Your official manufacturer details used on invoices and packing slips.</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Factory Name</label>
                <input
                  type="text"
                  disabled
                  value={BRAND_NAME}
                  className="mt-1 w-full rounded-xl border border-border bg-muted/40 p-3 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Factory WhatsApp</label>
                <input
                  type="text"
                  disabled
                  value={WHATSAPP}
                  className="mt-1 w-full rounded-xl border border-border bg-muted/40 p-3 text-xs font-semibold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Factory & Workshop Address</label>
                <input
                  type="text"
                  disabled
                  value={BRAND_ADDRESS}
                  className="mt-1 w-full rounded-xl border border-border bg-muted/40 p-3 text-xs font-semibold"
                />
              </div>
            </div>

            <div className="border-t border-border pt-6">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider">Default Security PIN</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Current PIN is <strong className="font-mono text-foreground">{ADMIN_PIN}</strong>. Edit the{" "}
                <code className="text-primary font-mono text-[11px]">ADMIN_PIN</code> constant at the top of{" "}
                <code className="text-primary font-mono text-[11px]">src/routes/admin.tsx</code> to change it.
              </p>
            </div>

            <div className="border-t border-border pt-6">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider">Factory Data Reset</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Reset your browser catalog back to the original default blanks styles if needed.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (confirm("Reset custom products back to factory defaults?")) {
                    localStorage.removeItem("urbanate_custom_products");
                    setProductList(defaultProducts as BlankGarment[]);
                    showToast("Reset to factory defaults");
                  }
                }}
                className="mt-3 rounded-full border border-destructive/40 bg-destructive/10 px-4 py-2 text-xs uppercase tracking-wider text-destructive hover:bg-destructive/20"
              >
                Reset To Default Catalog
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 1: ADD BLANK GARMENT WITH PHOTOS & SPECS               */}
      {/* Responsive fix: Sticky header & footer, internal scroll      */}
      {/* ============================================================ */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-3 sm:p-6 backdrop-blur-sm flex items-start justify-center">
          <div className="my-auto w-full max-w-2xl rounded-2xl sm:rounded-3xl border border-border bg-surface shadow-2xl flex flex-col max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-4rem)] overflow-hidden">
            {/* Sticky Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-5 py-4 sm:px-6 shrink-0">
              <div>
                <h2 className="font-display text-lg font-bold uppercase tracking-tight">Add Blank Garment</h2>
                <p className="text-xs text-muted-foreground">Create a new manufacturing style with specs and photos.</p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form id="add-blank-form" onSubmit={handleAddProduct} className="overflow-y-auto p-5 sm:p-6 space-y-5 flex-1">
              {/* Image Manager */}
              <div className="rounded-2xl border border-border bg-background p-4">
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                  <ImageIcon className="h-4 w-4 text-primary" /> Product Photos ({newProduct.images.length})
                </label>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Upload multiple photos from your phone or device, or paste image URLs. First photo is the catalog cover.
                </p>

                {newProduct.images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {newProduct.images.map((img, idx) => (
                      <div key={idx} className="group relative h-20 w-16 overflow-hidden rounded-xl border border-border bg-surface">
                        <img src={img} alt="" className="h-full w-full object-cover" />
                        <span className="absolute left-1 top-1 rounded bg-background/90 px-1 text-[9px] font-bold">
                          {idx === 0 ? "Cover" : idx + 1}
                        </span>
                        <div className="absolute inset-0 flex items-center justify-center gap-1 bg-background/70 opacity-0 transition-opacity group-hover:opacity-100">
                          {idx !== 0 && (
                            <button
                              type="button"
                              onClick={() => setPrimaryImage(idx, false)}
                              className="rounded bg-primary px-1 text-[9px] text-primary-foreground"
                            >
                              Top
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(idx, false)}
                            className="rounded bg-destructive p-1 text-destructive-foreground"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="file"
                    ref={addFileInputRef}
                    accept="image/*"
                    multiple
                    onChange={(e) => handleImageUpload(e, false)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => addFileInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface px-4 py-2 text-xs font-semibold hover:border-foreground"
                  >
                    <Upload className="h-3.5 w-3.5" /> Upload From Device
                  </button>

                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="url"
                      placeholder="Or paste image URL..."
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      className="flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => addImageUrl(false)}
                      className="rounded-xl bg-foreground px-3 py-2 text-xs font-semibold text-background"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Title & Category */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Garment Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 240GSM Heavyweight Blank Tee"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs outline-none focus:border-foreground"
                  />
                </div>

                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Category</label>
                  <select
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value as (typeof categories)[number] })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs outline-none focus:border-foreground"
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
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Sample Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-bold outline-none focus:border-foreground"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Bulk Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    value={newProduct.bulkPrice}
                    onChange={(e) => setNewProduct({ ...newProduct, bulkPrice: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-bold outline-none focus:border-foreground"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Factory Stock</label>
                  <input
                    type="number"
                    required
                    value={newProduct.stock}
                    onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-bold outline-none focus:border-foreground"
                  />
                </div>
              </div>

              {/* Sale Toggle & Sale Price */}
              <div className="rounded-2xl border border-border bg-background p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-foreground">Put on Sale / Clearance</label>
                    <p className="text-[11px] text-muted-foreground">Displays a SALE badge and crossed-out regular price</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={newProduct.onSale}
                    onChange={(e) => setNewProduct({ ...newProduct, onSale: e.target.checked })}
                    className="h-4 w-4 rounded accent-primary"
                  />
                </div>

                {newProduct.onSale && (
                  <div className="mt-3">
                    <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Sale Price (ZAR)</label>
                    <input
                      type="number"
                      value={newProduct.salePrice}
                      onChange={(e) => setNewProduct({ ...newProduct, salePrice: Number(e.target.value) })}
                      className="mt-1 w-full rounded-xl border border-border bg-surface p-3 text-xs font-bold outline-none focus:border-foreground"
                    />
                  </div>
                )}
              </div>

              {/* Manufacturing Specs */}
              <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-foreground">Manufacturing & Brand Specs</p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Fabric Weight / GSM</label>
                    <input
                      type="text"
                      value={newProduct.gsm}
                      onChange={(e) => setNewProduct({ ...newProduct, gsm: e.target.value })}
                      placeholder="e.g. 240 GSM Heavyweight"
                      className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none focus:border-foreground"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Fabric Composition</label>
                    <input
                      type="text"
                      value={newProduct.fabric}
                      onChange={(e) => setNewProduct({ ...newProduct, fabric: e.target.value })}
                      placeholder="e.g. 100% Combed Ringspun Cotton"
                      className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none focus:border-foreground"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Garment Silhouette / Fit</label>
                    <input
                      type="text"
                      value={newProduct.fit}
                      onChange={(e) => setNewProduct({ ...newProduct, fit: e.target.value })}
                      placeholder="e.g. Boxy / Drop-Shoulder"
                      className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none focus:border-foreground"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Printing Suitability</label>
                    <input
                      type="text"
                      value={newProduct.printMethods}
                      onChange={(e) => setNewProduct({ ...newProduct, printMethods: e.target.value })}
                      placeholder="e.g. Screen Print, DTG, Embroidery"
                      className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none focus:border-foreground"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 pt-1 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newProduct.tearAwayTag}
                    onChange={(e) => setNewProduct({ ...newProduct, tearAwayTag: e.target.checked })}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  <span>Tear-Away Neck Tag (Easy brand relabeling)</span>
                </label>
              </div>

              {/* Sizes Available */}
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Available Factory Sizes</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALL_SIZES.map((sz) => {
                    const isChecked = newProduct.sizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          const updatedSizes = isChecked
                            ? newProduct.sizes.filter((s) => s !== sz)
                            : [...newProduct.sizes, sz];
                          setNewProduct({ ...newProduct, sizes: updatedSizes });
                        }}
                        className={cn(
                          "h-8 px-3 rounded-lg border text-xs font-semibold transition-colors",
                          isChecked ? "bg-primary text-primary-foreground border-primary" : "border-border bg-background text-muted-foreground"
                        )}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Description / Notes for Brands</label>
                <textarea
                  rows={2}
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs outline-none focus:border-foreground"
                />
              </div>
            </form>

            {/* Sticky Modal Footer */}
            <div className="sticky bottom-0 z-10 flex items-center justify-end gap-3 border-t border-border bg-surface px-5 py-4 sm:px-6 shrink-0">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-full border border-border px-5 py-2.5 text-xs uppercase tracking-wider hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="add-blank-form"
                className="rounded-full bg-primary px-6 py-2.5 text-xs uppercase tracking-wider text-primary-foreground font-semibold shadow-md active:scale-95 transition-transform"
              >
                Save Blank Style
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: EDIT BLANK GARMENT WITH PHOTOS & SPECS              */}
      {/* Responsive fix: Sticky header & footer, internal scroll      */}
      {/* ============================================================ */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-3 sm:p-6 backdrop-blur-sm flex items-start justify-center">
          <div className="my-auto w-full max-w-2xl rounded-2xl sm:rounded-3xl border border-border bg-surface shadow-2xl flex flex-col max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-4rem)] overflow-hidden">
            {/* Sticky Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-5 py-4 sm:px-6 shrink-0">
              <div>
                <h2 className="font-display text-lg font-bold uppercase tracking-tight">Edit Blank Garment</h2>
                <p className="text-xs text-muted-foreground">Update photos, technical manufacturing specs, or pricing.</p>
              </div>
              <button
                onClick={() => setEditingProduct(null)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form id="edit-blank-form" onSubmit={handleUpdateProduct} className="overflow-y-auto p-5 sm:p-6 space-y-5 flex-1">
              {/* Image Manager for Editing */}
              <div className="rounded-2xl border border-border bg-background p-4">
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                  <ImageIcon className="h-4 w-4 text-primary" /> Product Photos ({editingProduct.images?.length || 0})
                </label>

                {editingProduct.images && editingProduct.images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {editingProduct.images.map((img, idx) => (
                      <div key={idx} className="group relative h-20 w-16 overflow-hidden rounded-xl border border-border bg-surface">
                        <img src={img} alt="" className="h-full w-full object-cover" />
                        <span className="absolute left-1 top-1 rounded bg-background/90 px-1 text-[9px] font-bold">
                          {idx === 0 ? "Cover" : idx + 1}
                        </span>
                        <div className="absolute inset-0 flex items-center justify-center gap-1 bg-background/70 opacity-0 transition-opacity group-hover:opacity-100">
                          {idx !== 0 && (
                            <button
                              type="button"
                              onClick={() => setPrimaryImage(idx, true)}
                              className="rounded bg-primary px-1 text-[9px] text-primary-foreground"
                            >
                              Top
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(idx, true)}
                            className="rounded bg-destructive p-1 text-destructive-foreground"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="file"
                    ref={editFileInputRef}
                    accept="image/*"
                    multiple
                    onChange={(e) => handleImageUpload(e, true)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => editFileInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface px-4 py-2 text-xs font-semibold hover:border-foreground"
                  >
                    <Upload className="h-3.5 w-3.5" /> Upload More Photos
                  </button>

                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="url"
                      placeholder="Or paste image URL..."
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      className="flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => addImageUrl(true)}
                      className="rounded-xl bg-foreground px-3 py-2 text-xs font-semibold text-background"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Title & Category */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Garment Title</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs outline-none focus:border-foreground"
                  />
                </div>

                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Category</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value as (typeof categories)[number] })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs outline-none focus:border-foreground"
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
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Sample Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-bold outline-none focus:border-foreground"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Bulk Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.bulkPrice || Math.round(editingProduct.price * 0.85)}
                    onChange={(e) => setEditingProduct({ ...editingProduct, bulkPrice: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-bold outline-none focus:border-foreground"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Factory Stock</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.stock || 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-bold outline-none focus:border-foreground"
                  />
                </div>
              </div>

              {/* Sale Toggle & Sale Price */}
              <div className="rounded-2xl border border-border bg-background p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-foreground">Put on Sale / Clearance</label>
                    <p className="text-[11px] text-muted-foreground">Displays a SALE badge and crossed-out regular price</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={editingProduct.onSale || false}
                    onChange={(e) => setEditingProduct({ ...editingProduct, onSale: e.target.checked })}
                    className="h-4 w-4 rounded accent-primary"
                  />
                </div>

                {editingProduct.onSale && (
                  <div className="mt-3">
                    <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Sale Price (ZAR)</label>
                    <input
                      type="number"
                      value={editingProduct.salePrice || Math.round(editingProduct.price * 0.8)}
                      onChange={(e) => setEditingProduct({ ...editingProduct, salePrice: Number(e.target.value) })}
                      className="mt-1 w-full rounded-xl border border-border bg-surface p-3 text-xs font-bold outline-none focus:border-foreground"
                    />
                  </div>
                )}
              </div>

              {/* Specs */}
              <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-foreground">Manufacturing & Brand Specs</p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Fabric Weight / GSM</label>
                    <input
                      type="text"
                      value={editingProduct.gsm || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, gsm: e.target.value })}
                      placeholder="e.g. 240 GSM Heavyweight"
                      className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none focus:border-foreground"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Fabric Composition</label>
                    <input
                      type="text"
                      value={editingProduct.fabric || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, fabric: e.target.value })}
                      placeholder="e.g. 100% Combed Cotton"
                      className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none focus:border-foreground"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Garment Silhouette / Fit</label>
                    <input
                      type="text"
                      value={editingProduct.fit || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, fit: e.target.value })}
                      placeholder="e.g. Boxy / Drop-Shoulder"
                      className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none focus:border-foreground"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Printing Suitability</label>
                    <input
                      type="text"
                      value={editingProduct.printMethods || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, printMethods: e.target.value })}
                      placeholder="e.g. Screen Print, DTG, Embroidery"
                      className="mt-1 w-full rounded-xl border border-border bg-surface p-2.5 text-xs outline-none focus:border-foreground"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 pt-1 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.tearAwayTag ?? true}
                    onChange={(e) => setEditingProduct({ ...editingProduct, tearAwayTag: e.target.checked })}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  <span>Tear-Away Neck Tag (Easy brand relabeling)</span>
                </label>
              </div>

              {/* Sizes Available */}
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Available Factory Sizes</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALL_SIZES.map((sz) => {
                    const isChecked = editingProduct.sizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          const updatedSizes = isChecked
                            ? editingProduct.sizes.filter((s) => s !== sz)
                            : [...editingProduct.sizes, sz];
                          setEditingProduct({ ...editingProduct, sizes: updatedSizes });
                        }}
                        className={cn(
                          "h-8 px-3 rounded-lg border text-xs font-semibold transition-colors",
                          isChecked ? "bg-primary text-primary-foreground border-primary" : "border-border bg-background text-muted-foreground"
                        )}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Description / Notes for Brands</label>
                <textarea
                  rows={2}
                  value={editingProduct.description}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs outline-none focus:border-foreground"
                />
              </div>
            </form>

            {/* Sticky Modal Footer */}
            <div className="sticky bottom-0 z-10 flex items-center justify-end gap-3 border-t border-border bg-surface px-5 py-4 sm:px-6 shrink-0">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-full border border-border px-5 py-2.5 text-xs uppercase tracking-wider hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-blank-form"
                className="rounded-full bg-primary px-6 py-2.5 text-xs uppercase tracking-wider text-primary-foreground font-semibold shadow-md active:scale-95 transition-transform"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: CREATE COUPON CODE                                  */}
      {/* ============================================================ */}
      {showAddCouponModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-3 sm:p-6 backdrop-blur-sm flex items-start justify-center">
          <div className="my-auto w-full max-w-md rounded-2xl sm:rounded-3xl border border-border bg-surface shadow-2xl flex flex-col overflow-hidden">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-5 py-4 shrink-0">
              <h2 className="font-display text-lg font-bold uppercase tracking-tight">Create Coupon Code</h2>
              <button
                onClick={() => setShowAddCouponModal(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddCoupon} className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Coupon Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LAUNCH15"
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-mono font-bold outline-none focus:border-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Discount Type</label>
                  <select
                    value={newCoupon.type}
                    onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as "percent" | "fixed" })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs outline-none focus:border-foreground"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed ZAR (R)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {newCoupon.type === "percent" ? "Discount %" : "Discount R"}
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newCoupon.value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-bold outline-none focus:border-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Minimum Order Amount (ZAR)</label>
                <input
                  type="number"
                  min={0}
                  value={newCoupon.minOrder}
                  onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs font-bold outline-none focus:border-foreground"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddCouponModal(false)}
                  className="rounded-full border border-border px-5 py-2.5 text-xs uppercase tracking-wider hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-primary px-6 py-2.5 text-xs uppercase tracking-wider text-primary-foreground font-semibold"
                >
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 4: PRINTABLE ORDER / PACKING SLIP                      */}
      {/* ============================================================ */}
      {selectedOrderForPrint && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-3 sm:p-6 backdrop-blur-sm flex items-start justify-center">
          <div className="my-auto w-full max-w-2xl rounded-2xl sm:rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h2 className="font-display text-xl font-bold uppercase tracking-tight">Factory Packing Slip</h2>
                <p className="text-xs text-muted-foreground font-mono">Order Ref: #{selectedOrderForPrint.reference}</p>
              </div>
              <button
                onClick={() => setSelectedOrderForPrint(null)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-6 text-xs" id="printable-slip">
              <div className="flex justify-between border-b border-border pb-4">
                <div>
                  <p className="font-bold text-foreground uppercase">{BRAND_NAME}</p>
                  <p className="text-muted-foreground">{BRAND_ADDRESS}</p>
                  <p className="text-muted-foreground">WhatsApp: {WHATSAPP}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">Dispatch To:</p>
                  <p className="text-foreground font-semibold">{selectedOrderForPrint.customerName}</p>
                  <p className="text-muted-foreground">{selectedOrderForPrint.phone}</p>
                  <p className="text-muted-foreground">{selectedOrderForPrint.email}</p>
                  <p className="text-muted-foreground mt-1 max-w-xs">{selectedOrderForPrint.address}</p>
                </div>
              </div>

              <div>
                <h4 className="font-bold uppercase tracking-wider text-[11px] text-muted-foreground mb-2">Garments & Specs</h4>
                <div className="rounded-xl border border-border divide-y divide-border">
                  {selectedOrderForPrint.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between p-3">
                      <div>
                        <p className="font-bold text-foreground">{it.name}</p>
                        <p className="text-muted-foreground text-[11px]">Size: {it.size} {it.color ? `| Color: ${it.color}` : ""}</p>
                      </div>
                      <div className="text-right font-mono">
                        <p className="font-bold">{it.qty} units</p>
                        <p className="text-muted-foreground">{formatPrice(it.price * it.qty)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between border-t border-border pt-4">
                <div>
                  <p className="text-muted-foreground">Courier: {selectedOrderForPrint.courier || "Factory Courier"}</p>
                  <p className="text-muted-foreground">Waybill: {selectedOrderForPrint.trackingNumber || "Pending"}</p>
                </div>
                <div className="text-right">
                  <p className="text-muted-foreground">Total Invoice:</p>
                  <p className="font-display text-xl font-bold">{formatPrice(selectedOrderForPrint.total)}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
              <button
                onClick={() => setSelectedOrderForPrint(null)}
                className="rounded-full border border-border px-5 py-2 text-xs uppercase tracking-wider hover:bg-muted"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-xs uppercase tracking-wider text-primary-foreground font-semibold"
              >
                <Printer className="h-4 w-4" /> Print Packing Slip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}




