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

export function AdminDashboard() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [tab, setTab] = useState<"orders" | "inventory" | "products" | "wholesale" | "settings">("products");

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
  });

  // Image URL Input Helper
  const [imageUrlInput, setImageUrlInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Variant Inventory stock matrix
  const [variantStock, setVariantStock] = useState<Record<string, number>>({});

  useEffect(() => {
    if (sessionStorage.getItem("urbanate_admin_auth") === "true") {
      setAuthenticated(true);
    }

    // Load orders
    const savedOrders = localStorage.getItem("urbanate_orders");
    if (savedOrders) {
      try {
        setOrders(JSON.parse(savedOrders));
      } catch (e) {
        console.error("Failed to load orders", e);
      }
    }

    // Load custom products
    const savedProducts = localStorage.getItem("urbanate_custom_products");
    if (savedProducts) {
      try {
        setProductList(JSON.parse(savedProducts));
      } catch (e) {
        console.error("Failed to load custom products", e);
      }
    }

    // Load variant stock
    const savedVariants = localStorage.getItem("urbanate_variant_stock");
    if (savedVariants) {
      try {
        setVariantStock(JSON.parse(savedVariants));
      } catch (e) {
        console.error("Failed to load variant stock", e);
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
    sessionStorage.removeItem("urbanate_admin_auth");
    setAuthenticated(false);
  };

  // Save product catalog
  const persistProducts = (updated: BlankGarment[]) => {
    setProductList(updated);
    localStorage.setItem("urbanate_custom_products", JSON.stringify(updated));
  };

  // Image Upload Handler (Converts file to Base64 for instant storage & preview)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isEditing = false) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          const imgUrl = reader.result;
          if (isEditing && editingProduct) {
            setEditingProduct({
              ...editingProduct,
              images: [...(editingProduct.images || []), imgUrl],
            });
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

  const removeImage = (index: number, isEditing = false) => {
    if (isEditing && editingProduct) {
      const updatedImages = (editingProduct.images || []).filter((_, i) => i !== index);
      setEditingProduct({ ...editingProduct, images: updatedImages });
    } else {
      setNewProduct((prev) => ({
        ...prev,
        images: prev.images.filter((_, i) => i !== index),
      }));
    }
  };

  const setPrimaryImage = (index: number, isEditing = false) => {
    if (isEditing && editingProduct) {
      const imgs = [...(editingProduct.images || [])];
      const [selected] = imgs.splice(index, 1);
      if (selected) imgs.unshift(selected);
      setEditingProduct({ ...editingProduct, images: imgs });
    } else {
      const imgs = [...newProduct.images];
      const [selected] = imgs.splice(index, 1);
      if (selected) imgs.unshift(selected);
      setNewProduct((prev) => ({ ...prev, images: imgs }));
    }
  };

  // Add Blank Garment
  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const created: BlankGarment = {
      id: String(Date.now()),
      slug: newProduct.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name: newProduct.name,
      price: Number(newProduct.price),
      bulkPrice: Number(newProduct.bulkPrice || newProduct.price * 0.85),
      category: newProduct.category,
      images: newProduct.images,
      sizes: newProduct.sizes,
      stock: Number(newProduct.stock),
      gsm: newProduct.gsm,
      fabric: newProduct.fabric,
      fit: newProduct.fit,
      tearAwayTag: newProduct.tearAwayTag,
      printMethods: newProduct.printMethods,
      description: newProduct.description,
      createdAt: Date.now(),
      sold: 0,
    };

    persistProducts([created, ...productList]);
    setShowAddModal(false);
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
      description: "Premium blank garment engineered for brand labels.",
      images: [],
    });
  };

  // Update Blank Garment
  const handleUpdateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const updated = productList.map((p) => (p.id === editingProduct.id ? editingProduct : p));
    persistProducts(updated);
    setEditingProduct(null);
  };

  // Duplicate Blank Garment
  const handleDuplicateProduct = (garment: BlankGarment) => {
    const duplicated: BlankGarment = {
      ...garment,
      id: String(Date.now()),
      slug: `${garment.slug}-copy-${Date.now().toString().slice(-4)}`,
      name: `${garment.name} (Copy)`,
      createdAt: Date.now(),
      sold: 0,
    };
    persistProducts([duplicated, ...productList]);
  };

  // Delete Blank Garment
  const handleDeleteProduct = (productId: string) => {
    if (confirm("Remove this blank garment from your factory catalog?")) {
      persistProducts(productList.filter((p) => p.id !== productId));
    }
  };

  // Quick Stock Adjuster
  const quickStockAdjust = (productId: string, amount: number) => {
    const updated = productList.map((p) =>
      p.id === productId ? { ...p, stock: Math.max(0, p.stock + amount) } : p
    );
    persistProducts(updated);
  };

  // Variant Stock Matrix Adjuster
  const updateVariantCount = (key: string, delta: number) => {
    const current = variantStock[key] ?? 20;
    const updated = Math.max(0, current + delta);
    const newStock = { ...variantStock, [key]: updated };
    setVariantStock(newStock);
    localStorage.setItem("urbanate_variant_stock", JSON.stringify(newStock));
  };

  // Order Operations
  const updateOrder = (orderId: string, updates: Partial<StoredOrder>) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, ...updates } : o));
    setOrders(updated);
    localStorage.setItem("urbanate_orders", JSON.stringify(updated));
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus = statusFilter === "All" || o.status === statusFilter;
      const query = searchQuery.toLowerCase();
      return (
        matchesStatus &&
        (o.customerName.toLowerCase().includes(query) ||
          o.reference.toLowerCase().includes(query) ||
          o.phone.includes(query) ||
          o.email.toLowerCase().includes(query))
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const filteredCatalog = useMemo(() => {
    return catalogFilter === "All"
      ? productList
      : productList.filter((p) => p.category === catalogFilter);
  }, [productList, catalogFilter]);

  // Export orders to CSV
  const exportOrdersToCSV = () => {
    if (orders.length === 0) return;
    const headers = ["Reference,Date,Customer,Email,Phone,Address,Items,Total(ZAR),Status,Courier,Tracking"];
    const rows = orders.map((o) => {
      const itemsList = o.items.map((i) => `${i.qty}x ${i.name} (${i.size})`).join("; ");
      return `"${o.reference}","${o.createdAt || new Date().toLocaleDateString()}","${o.customerName}","${o.email}","${o.phone}","${o.address.replace(/"/g, '""')}","${itemsList}","${o.total}","${o.status}","${o.courier || ""}","${o.trackingNumber || ""}"`;
    });
    const blob = new Blob([[headers, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `urbanate-factory-orders-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // WhatsApp Alert Generator
  const openWhatsAppCustomerAlert = (order: StoredOrder) => {
    const cleanPhone = order.phone.replace(/[^0-9]/g, "");
    const courierInfo = order.courier
      ? ` via ${order.courier} (Tracking: ${order.trackingNumber || "In progress"})`
      : "";
    const message = encodeURIComponent(
      `Hi ${order.customerName}! Your Urbanate Designs blanks manufacturing order #${order.reference} status is now: ${order.status}${courierInfo}. Thank you for producing with Urbanate Designs.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, "_blank");
  };

  // Metrics
  const totalRevenue = orders.reduce((sum, o) => sum + (o.status === "Paid" ? o.total : 0), 0);
  const pendingCount = orders.filter((o) => o.status === "Pending" || o.status === "In Production").length;
  const dispatchedCount = orders.filter((o) => o.status === "Dispatched").length;
  const lowStockCount = productList.filter((p) => p.stock < 15).length;

  if (!authenticated) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center px-5">
        <div className="w-full rounded-3xl border border-border bg-surface p-8 text-center shadow-soft">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
            <Lock className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <h1 className="font-display mt-6 text-xl font-extrabold uppercase tracking-tight">Urbanate Admin</h1>
          <p className="mt-2 text-xs text-muted-foreground">Manufacturer & Blanks Production Portal</p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter PIN (Default: 1234)"
              autoFocus
              className="h-12 w-full rounded-full border border-border bg-background px-5 text-center font-display tracking-widest outline-none focus:border-foreground"
            />
            {pinError && <p className="text-xs text-destructive">Incorrect PIN. Try again.</p>}
            <button
              type="submit"
              className="h-12 w-full rounded-full bg-primary text-xs font-semibold uppercase tracking-[0.2em] text-primary-foreground transition-transform hover:scale-[1.02]"
            >
              Enter Factory Portal
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px] px-5 pb-28 pt-24 sm:pt-28 md:px-10">
      {/* Factory Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Apparel Blanks Manufacturing & Supply
          </span>
          <h1 className="font-display mt-2 text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">
            {BRAND_NAME}
          </h1>
          <p className="text-xs text-muted-foreground">{BRAND_ADDRESS} · Durban Blanks Workshop</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={exportOrdersToCSV}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
            title="Download CSV for couriers or accounting"
          >
            <Download className="h-3.5 w-3.5" /> Export Orders
          </button>
          <button
            onClick={handleLogout}
            className="rounded-full border border-border px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            Log Out
          </button>
          <Link
            to="/"
            className="rounded-full bg-primary px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-primary-foreground hover:opacity-90"
          >
            Storefront
          </Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Paid Sales</span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold">{formatPrice(totalRevenue)}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{orders.length} orders recorded</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Production / Pending</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold">{pendingCount}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{dispatchedCount} dispatched to brands</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Active Blank Styles</span>
            <Package className="h-4 w-4 text-primary" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold">{productList.length}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Across {categories.length} categories</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Low Stock Warning</span>
            <AlertTriangle className={cn("h-4 w-4", lowStockCount > 0 ? "text-rose-500" : "text-muted-foreground")} />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold">{lowStockCount}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Garments under 15 units</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-border pb-px">
        {[
          { key: "products", label: `Blank Garments & Photos (${productList.length})`, icon: Package },
          { key: "orders", label: `Brand Orders (${orders.length})`, icon: ShoppingCart },
          { key: "inventory", label: "Variant Size/Color Matrix", icon: Layers },
          { key: "wholesale", label: "Wholesale & Bulk Tiers", icon: TrendingUp },
          { key: "settings", label: "Factory Settings", icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          const isActive = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key as any)}
              className={cn(
                "inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold uppercase tracking-wider transition-colors",
                isActive
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PRODUCT CATALOG & IMAGE CONTROLS */}
      {tab === "products" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase text-muted-foreground">Filter:</span>
              {["All", ...categories].map((c) => (
                <button
                  key={c}
                  onClick={() => setCatalogFilter(c)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold uppercase transition-colors",
                    catalogFilter === c
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-surface text-muted-foreground hover:text-foreground"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-primary-foreground shadow-lift"
            >
              <Plus className="h-4 w-4" /> Add Blank Garment
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-soft">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-background/50 text-muted-foreground uppercase tracking-wider">
                <tr>
                  <th className="p-4">Photo</th>
                  <th className="p-4">Garment Title & Category</th>
                  <th className="p-4">Manufacturing Specs</th>
                  <th className="p-4">Sample / Bulk Price</th>
                  <th className="p-4">Factory Stock</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y border-border">
                {filteredCatalog.map((p) => {
                  const hasImages = p.images && p.images.length > 0;
                  return (
                    <tr key={p.id} className="hover:bg-background/40">
                      {/* Photo Thumbnail */}
                      <td className="p-4">
                        <div className="relative h-14 w-12 overflow-hidden rounded-lg border border-border bg-background">
                          {hasImages ? (
                            <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="grid h-full w-full place-items-center text-muted-foreground">
                              <ImageIcon className="h-5 w-5 opacity-40" />
                            </div>
                          )}
                          {hasImages && (
                            <span className="absolute bottom-0 right-0 rounded-tl bg-background/90 px-1 text-[9px] font-bold">
                              {p.images.length}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Title & Category */}
                      <td className="p-4">
                        <p className="font-semibold text-sm">{p.name}</p>
                        <p className="mt-0.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                          {p.category}
                        </p>
                        {p.tearAwayTag && (
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-emerald-600">
                            <CheckCircle className="h-3 w-3" /> Relabel ready (Tear-away tag)
                          </span>
                        )}
                      </td>

                      {/* Manufacturing Specs */}
                      <td className="p-4">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-foreground">
                            {p.gsm || "Standard Weight"} · {p.fit || "Regular Fit"}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {p.fabric || "Cotton Blank"}
                          </p>
                          <p className="text-[10px] text-muted-foreground font-mono">
                            Sizes: {p.sizes?.join(", ") || "S – 2XL"}
                          </p>
                        </div>
                      </td>

                      {/* Pricing */}
                      <td className="p-4">
                        <p className="font-bold">{formatPrice(p.price)} <span className="text-[10px] font-normal text-muted-foreground">sample</span></p>
                        <p className="text-[11px] text-emerald-600 font-semibold">
                          {formatPrice(p.bulkPrice || p.price * 0.85)} <span className="text-[10px] font-normal">bulk</span>
                        </p>
                      </td>

                      {/* Stock with quick buttons */}
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => quickStockAdjust(p.id, -5)}
                            className="h-6 w-6 rounded bg-background border border-border text-xs font-bold hover:bg-border"
                            title="Subtract 5 units"
                          >
                            -5
                          </button>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-1 text-[11px] font-semibold text-center min-w-[65px]",
                              p.stock < 15 ? "bg-rose-500/10 text-rose-500" : "bg-primary/10 text-primary"
                            )}
                          >
                            {p.stock} pcs
                          </span>
                          <button
                            onClick={() => quickStockAdjust(p.id, 5)}
                            className="h-6 w-6 rounded bg-background border border-border text-xs font-bold hover:bg-border"
                            title="Add 5 units"
                          >
                            +5
                          </button>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-right space-x-1.5">
                        <button
                          onClick={() => setEditingProduct(p)}
                          className="rounded-lg border border-border bg-background p-2 text-muted-foreground hover:text-foreground"
                          title="Attach images & edit garment specs"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDuplicateProduct(p)}
                          className="rounded-lg border border-border bg-background p-2 text-muted-foreground hover:text-foreground"
                          title="Duplicate blank style"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          className="rounded-lg border border-border bg-background p-2 text-muted-foreground hover:text-destructive"
                          title="Delete from factory catalog"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: BRAND ORDERS & PRODUCTION */}
      {tab === "orders" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[260px] flex-1 sm:max-w-md">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search orders, phone, brand name, URB- ref..."
                className="h-10 w-full rounded-full border border-border bg-surface pl-10 pr-4 text-xs outline-none focus:border-foreground"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {["All", "Paid", "Pending", "In Production", "Dispatched", "Delivered"].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors",
                    statusFilter === st
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-surface text-muted-foreground hover:text-foreground"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border py-20 text-center">
              <ShoppingCart className="mx-auto h-8 w-8 text-muted-foreground/40" />
              <p className="mt-3 text-sm font-semibold">No orders recorded yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Customer blank checkouts will populate here automatically.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredOrders.map((order) => (
                <div key={order.id} className="rounded-2xl border border-border bg-surface p-6 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-primary">
                          #{order.reference}
                        </span>
                        <span className="text-xs text-muted-foreground">· {order.createdAt || "Recent order"}</span>
                      </div>
                      <h3 className="font-display mt-1 text-base font-bold">{order.customerName}</h3>
                      <p className="text-xs text-muted-foreground">
                        {order.phone} · {order.email}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-display text-xl font-extrabold">{formatPrice(order.total)}</span>
                      <select
                        value={order.status}
                        onChange={(e) => updateOrder(order.id, { status: e.target.value as StoredOrder["status"] })}
                        className={cn(
                          "rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-wider outline-none",
                          order.status === "Paid" && "border-emerald-500/40 bg-emerald-500/10 text-emerald-600",
                          order.status === "In Production" && "border-purple-500/40 bg-purple-500/10 text-purple-600",
                          order.status === "Dispatched" && "border-blue-500/40 bg-blue-500/10 text-blue-600",
                          order.status === "Pending" && "border-amber-500/40 bg-amber-500/10 text-amber-600",
                          order.status === "Delivered" && "border-neutral-500/40 bg-neutral-500/10 text-neutral-600"
                        )}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                        <option value="In Production">In Production / Sewing</option>
                        <option value="Dispatched">Dispatched via Courier</option>
                        <option value="Delivered">Delivered</option>
                      </select>

                      <button
                        onClick={() => openWhatsAppCustomerAlert(order)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-600 hover:bg-emerald-500/20"
                        title="Send WhatsApp update to brand customer"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </button>

                      <button
                        onClick={() => setSelectedOrderForPrint(order)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
                      >
                        <Printer className="h-3.5 w-3.5" /> Packing Slip
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Shipping Address
                      </p>
                      <p className="mt-1 text-xs leading-relaxed">{order.address}</p>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Blanks to Pack
                      </p>
                      <ul className="mt-1 space-y-1.5 text-xs">
                        {order.items.map((it, idx) => (
                          <li key={idx} className="flex justify-between border-b border-border/50 pb-1">
                            <span>
                              <strong>{it.qty}x</strong> {it.name}{" "}
                              <span className="text-muted-foreground">
                                ({it.size}{it.color ? ` · ${it.color}` : ""})
                              </span>
                            </span>
                            <span className="font-semibold">{formatPrice(it.price * it.qty)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        <Truck className="h-3.5 w-3.5" /> Courier & Waybill
                      </p>
                      <div className="mt-2 space-y-2">
                        <input
                          type="text"
                          placeholder="Courier (e.g. Courier Guy, Paxi, Fastway)"
                          value={order.courier || ""}
                          onChange={(e) => updateOrder(order.id, { courier: e.target.value })}
                          className="h-8 w-full rounded-lg border border-border bg-surface px-3 text-xs outline-none focus:border-foreground"
                        />
                        <input
                          type="text"
                          placeholder="Waybill / Tracking #"
                          value={order.trackingNumber || ""}
                          onChange={(e) => updateOrder(order.id, { trackingNumber: e.target.value })}
                          className="h-8 w-full rounded-lg border border-border bg-surface px-3 font-mono text-xs outline-none focus:border-foreground"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VARIANT STOCK MATRIX */}
      {tab === "inventory" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-lg font-bold uppercase tracking-tight">Variant Stock Matrix</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Real-time size and color breakdown across Black and White blanks.
            </p>

            <div className="mt-6 space-y-6">
              {productList.map((p) => {
                const sizes = p.sizes && p.sizes.length > 0 ? p.sizes : ["S", "M", "L", "XL", "2XL"];
                const colors = ["Black", "White"];
                return (
                  <div key={p.id} className="rounded-xl border border-border/80 bg-background p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                      <div>
                        <h3 className="font-display text-sm font-bold">{p.name}</h3>
                        <p className="text-[11px] text-muted-foreground">
                          {p.gsm || "Standard"} · Category: {p.category} · Unit: {formatPrice(p.price)}
                        </p>
                      </div>
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
                        Total Factory Stock: {p.stock} pcs
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {colors.map((color) => (
                        <div key={color} className="rounded-lg border border-border bg-surface p-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "h-3 w-3 rounded-full border",
                                color === "Black" ? "bg-neutral-900 border-neutral-700" : "bg-white border-neutral-300"
                              )}
                            />
                            <span className="text-xs font-bold uppercase tracking-wider">{color} Blanks</span>
                          </div>

                          <div className="mt-3 grid grid-cols-5 gap-2">
                            {sizes.map((sz) => {
                              const key = `${p.id}-${color}-${sz}`;
                              const count = variantStock[key] ?? 15;
                              const isLow = count < 5;
                              return (
                                <div
                                  key={sz}
                                  className={cn(
                                    "rounded-lg border p-2 text-center",
                                    isLow ? "border-rose-500/40 bg-rose-500/5" : "border-border bg-background"
                                  )}
                                >
                                  <span className="text-[10px] font-bold text-muted-foreground">{sz}</span>
                                  <p className="font-display my-1 text-sm font-extrabold">{count}</p>
                                  <div className="flex justify-center gap-1">
                                    <button
                                      onClick={() => updateVariantCount(key, -1)}
                                      className="h-5 w-5 rounded bg-surface text-xs font-bold hover:bg-border"
                                    >
                                      -
                                    </button>
                                    <button
                                      onClick={() => updateVariantCount(key, 1)}
                                      className="h-5 w-5 rounded bg-surface text-xs font-bold hover:bg-border"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: WHOLESALE TIERS */}
      {tab === "wholesale" && (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-bold uppercase tracking-tight">Wholesale & Factory Bulk Tiers</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Automatic quantity discounting applied for brands, screen-printers, and retailers.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-background p-5">
              <span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase text-primary">
                Tier 1 — Sample / Single Run
              </span>
              <p className="font-display mt-3 text-2xl font-black">1 – 9 Units</p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">Base Unit Sample Rate</p>
              <p className="mt-2 text-xs text-muted-foreground">Standard pricing. Ideal for brand samples, fitting tests, and pre-orders.</p>
            </div>

            <div className="rounded-xl border border-border bg-background p-5">
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase text-emerald-600">
                Tier 2 — Brand Production
              </span>
              <p className="font-display mt-3 text-2xl font-black">10 – 49 Units</p>
              <p className="mt-1 text-xs font-semibold text-emerald-600">10% Wholesale Discount</p>
              <p className="mt-2 text-xs text-muted-foreground">Direct volume price reduction applied automatically in cart.</p>
            </div>

            <div className="rounded-xl border border-border bg-background p-5">
              <span className="rounded-full bg-purple-500/10 px-3 py-1 text-[10px] font-bold uppercase text-purple-600">
                Tier 3 — Factory Run
              </span>
              <p className="font-display mt-3 text-2xl font-black">50+ Units</p>
              <p className="mt-1 text-xs font-semibold text-purple-600">20% Manufacturing Discount</p>
              <p className="mt-2 text-xs text-muted-foreground">Deep factory discount rate with free courier delivery across Durban.</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FACTORY SETTINGS */}
      {tab === "settings" && (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-bold uppercase tracking-tight">Factory & Contact Settings</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Manufacturer Name</label>
                <input
                  type="text"
                  disabled
                  value={BRAND_NAME}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-4 text-xs font-semibold opacity-80"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Workshop Pickup Address</label>
                <input
                  type="text"
                  disabled
                  value={BRAND_ADDRESS}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-4 text-xs opacity-80"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">WhatsApp Business Line</label>
                <input
                  type="text"
                  disabled
                  value={WHATSAPP}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-4 text-xs font-mono opacity-80"
                />
              </div>
            </div>

            <div className="rounded-xl border border-border/80 bg-background p-5">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider">Default Security PIN</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Current PIN is <strong className="font-mono text-foreground">{ADMIN_PIN}</strong>. Edit the <code className="text-primary font-mono text-[11px]">ADMIN_PIN</code> constant at the top of <code className="text-primary font-mono text-[11px]">src/routes/admin.tsx</code> to change it.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD BLANK GARMENT WITH PHOTOS & SPECS */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-5 backdrop-blur-sm overflow-y-auto">
          <div className="my-8 w-full max-w-2xl rounded-3xl border border-border bg-surface p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h2 className="font-display text-xl font-bold uppercase tracking-tight">Add Blank Garment</h2>
                <p className="text-xs text-muted-foreground">Create a new manufacturing style with specs and product photos.</p>
              </div>
              <button onClick={() => setShowAddModal(false)} className="rounded p-1 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="mt-6 space-y-5">
              {/* Image Upload & Attachment Section */}
              <div className="rounded-2xl border border-border bg-background p-4">
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                  <ImageIcon className="h-4 w-4 text-primary" /> Product Photos & Garment Shots
                </label>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Upload photos from your device or paste image URLs. The first image becomes the cover photo.
                </p>

                {/* Image Previews */}
                {newProduct.images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-3">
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
                              onClick={() => setPrimaryImage(idx)}
                              title="Set as Cover"
                              className="rounded bg-primary px-1 text-[9px] text-primary-foreground"
                            >
                              Top
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="rounded bg-destructive p-1 text-destructive-foreground"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload Buttons */}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    multiple
                    onChange={(e) => handleFileUpload(e, false)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold hover:border-foreground"
                  >
                    <Upload className="h-3.5 w-3.5" /> Upload from Device
                  </button>

                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="url"
                      placeholder="Or paste image link (https://...)"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      className="h-9 flex-1 rounded-full border border-border bg-surface px-4 text-xs outline-none focus:border-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => addImageUrl(false)}
                      className="rounded-full border border-border bg-surface px-3 py-2 text-xs font-semibold hover:bg-border"
                    >
                      Add URL
                    </button>
                  </div>
                </div>
              </div>

              {/* Title & Category */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Garment Title</label>
                  <input
                    required
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    placeholder="e.g. 240GSM Heavyweight Blank Tee"
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Category</label>
                  <select
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value as any })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Pricing & Stock */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Sample Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Bulk Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    value={newProduct.bulkPrice}
                    onChange={(e) => setNewProduct({ ...newProduct, bulkPrice: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Factory Stock</label>
                  <input
                    type="number"
                    required
                    value={newProduct.stock}
                    onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
              </div>

              {/* Technical Manufacturing Specs */}
              <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Manufacturing & Brand Label Specs
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Fabric Weight / GSM</label>
                    <input
                      value={newProduct.gsm}
                      onChange={(e) => setNewProduct({ ...newProduct, gsm: e.target.value })}
                      placeholder="e.g. 240 GSM or 180 GSM Single Jersey"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Fabric Composition</label>
                    <input
                      value={newProduct.fabric}
                      onChange={(e) => setNewProduct({ ...newProduct, fabric: e.target.value })}
                      placeholder="e.g. 100% Combed Ringspun Cotton"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Garment Silhouette / Fit</label>
                    <input
                      value={newProduct.fit}
                      onChange={(e) => setNewProduct({ ...newProduct, fit: e.target.value })}
                      placeholder="e.g. Boxy Drop-Shoulder / Regular Fit"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Printing Suitability</label>
                    <input
                      value={newProduct.printMethods}
                      onChange={(e) => setNewProduct({ ...newProduct, printMethods: e.target.value })}
                      placeholder="e.g. Screen Print, DTG, Puff, Embroidery"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={newProduct.tearAwayTag}
                      onChange={(e) => setNewProduct({ ...newProduct, tearAwayTag: e.target.checked })}
                      className="h-4 w-4 rounded"
                    />
                    <span>Tear-Away Neck Tag (Easy brand relabeling)</span>
                  </label>
                </div>
              </div>

              {/* Sizes Available */}
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Available Sizes</label>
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
                          "h-8 px-3 rounded-lg border text-xs font-semibold",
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

              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-full border border-border px-5 py-2.5 text-xs uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-primary px-6 py-2.5 text-xs uppercase tracking-wider text-primary-foreground"
                >
                  Save Blank Style
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT GARMENT WITH PHOTOS & SPECS */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-5 backdrop-blur-sm overflow-y-auto">
          <div className="my-8 w-full max-w-2xl rounded-3xl border border-border bg-surface p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h2 className="font-display text-xl font-bold uppercase tracking-tight">Edit Blank Garment</h2>
                <p className="text-xs text-muted-foreground">Update photos, technical manufacturing specs, or pricing.</p>
              </div>
              <button onClick={() => setEditingProduct(null)} className="rounded p-1 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateProduct} className="mt-6 space-y-5">
              {/* Image Manager for Editing */}
              <div className="rounded-2xl border border-border bg-background p-4">
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                  <ImageIcon className="h-4 w-4 text-primary" /> Product Photos ({editingProduct.images?.length || 0})
                </label>

                {editingProduct.images && editingProduct.images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-3">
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

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handleFileUpload(e, true)}
                    className="hidden"
                    id="edit-file-upload"
                  />
                  <label
                    htmlFor="edit-file-upload"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold hover:border-foreground"
                  >
                    <Upload className="h-3.5 w-3.5" /> Upload from Device
                  </label>

                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="url"
                      placeholder="Or paste image URL"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      className="h-9 flex-1 rounded-full border border-border bg-surface px-4 text-xs outline-none focus:border-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => addImageUrl(true)}
                      className="rounded-full border border-border bg-surface px-3 py-2 text-xs font-semibold hover:bg-border"
                    >
                      Add URL
                    </button>
                  </div>
                </div>
              </div>

              {/* Title & Category */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Garment Title</label>
                  <input
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Category</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value as any })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Pricing & Stock */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Sample Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Bulk Price (ZAR)</label>
                  <input
                    type="number"
                    value={editingProduct.bulkPrice || ""}
                    onChange={(e) => setEditingProduct({ ...editingProduct, bulkPrice: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Factory Stock</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.stock}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
              </div>

              {/* Manufacturing Specs */}
              <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Manufacturing Specifications
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Fabric Weight / GSM</label>
                    <input
                      value={editingProduct.gsm || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, gsm: e.target.value })}
                      placeholder="e.g. 240 GSM Heavyweight"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Fabric Composition</label>
                    <input
                      value={editingProduct.fabric || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, fabric: e.target.value })}
                      placeholder="e.g. 100% Combed Cotton"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Garment Silhouette / Fit</label>
                    <input
                      value={editingProduct.fit || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, fit: e.target.value })}
                      placeholder="e.g. Boxy Oversized"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Print Compatibility</label>
                    <input
                      value={editingProduct.printMethods || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, printMethods: e.target.value })}
                      placeholder="e.g. Screen Print, DTG, Puff"
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={editingProduct.tearAwayTag ?? true}
                      onChange={(e) => setEditingProduct({ ...editingProduct, tearAwayTag: e.target.checked })}
                      className="h-4 w-4 rounded"
                    />
                    <span>Tear-Away Neck Tag (Relabel Ready for brands)</span>
                  </label>
                </div>
              </div>

              {/* Sizes Available */}
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Available Sizes</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALL_SIZES.map((sz) => {
                    const currentSizes = editingProduct.sizes || [];
                    const isChecked = currentSizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          const updated = isChecked
                            ? currentSizes.filter((s) => s !== sz)
                            : [...currentSizes, sz];
                          setEditingProduct({ ...editingProduct, sizes: updated });
                        }}
                        className={cn(
                          "h-8 px-3 rounded-lg border text-xs font-semibold",
                          isChecked ? "bg-primary text-primary-foreground border-primary" : "border-border bg-background text-muted-foreground"
                        )}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Description / Notes</label>
                <textarea
                  rows={2}
                  value={editingProduct.description}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs outline-none focus:border-foreground"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="rounded-full border border-border px-5 py-2.5 text-xs uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-primary px-6 py-2.5 text-xs uppercase tracking-wider text-primary-foreground"
                >
                  Update Blank Garment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: PACKING SLIP */}
      {selectedOrderForPrint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-5 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-surface p-8 shadow-2xl">
            <div className="flex justify-between items-start border-b border-border pb-4">
              <div>
                <h2 className="font-display text-xl font-bold uppercase">{BRAND_NAME}</h2>
                <p className="text-[11px] text-muted-foreground">{BRAND_ADDRESS}</p>
                <p className="text-[11px] text-muted-foreground">WhatsApp: {WHATSAPP}</p>
              </div>
              <div className="text-right">
                <span className="font-mono text-xs font-bold uppercase text-primary">
                  #{selectedOrderForPrint.reference}
                </span>
                <p className="text-[11px] text-muted-foreground">{selectedOrderForPrint.createdAt || "Recent"}</p>
              </div>
            </div>

            <div className="mt-4 border-b border-border pb-4 text-xs">
              <p className="font-bold uppercase tracking-wider text-muted-foreground">Dispatch Customer</p>
              <p className="font-semibold">{selectedOrderForPrint.customerName}</p>
              <p>{selectedOrderForPrint.phone} · {selectedOrderForPrint.email}</p>
              <p className="mt-1 text-muted-foreground">{selectedOrderForPrint.address}</p>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <p className="font-bold uppercase tracking-wider text-muted-foreground">Garments Included</p>
              <div className="divide-y border-border">
                {selectedOrderForPrint.items.map((it, i) => (
                  <div key={i} className="flex justify-between py-1.5">
                    <span>
                      {it.qty}x {it.name} ({it.size}{it.color ? `, ${it.color}` : ""})
                    </span>
                    <span className="font-mono font-semibold">{formatPrice(it.price * it.qty)}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between border-t border-border pt-3 font-bold text-sm">
                <span>Total Amount:</span>
                <span>{formatPrice(selectedOrderForPrint.total)}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-border">
              <button
                onClick={() => setSelectedOrderForPrint(null)}
                className="rounded-full border border-border px-5 py-2 text-xs uppercase tracking-wider"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-xs uppercase tracking-wider text-primary-foreground"
              >
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}



