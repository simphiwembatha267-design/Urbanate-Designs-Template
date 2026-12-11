import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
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
      { title: "Admin Portal — Urbanate Designs" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminDashboard,
});

// Default security PIN (change this as needed)
const ADMIN_PIN = "1234";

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
  status: "Paid" | "Pending" | "Dispatched" | "Delivered";
  courier?: string;
  trackingNumber?: string;
  createdAt: string;
}

export function AdminDashboard() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [tab, setTab] = useState<"orders" | "inventory" | "products" | "wholesale" | "settings">("orders");

  // Orders State
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [selectedOrderForPrint, setSelectedOrderForPrint] = useState<StoredOrder | null>(null);

  // Products & Inventory State
  const [productList, setProductList] = useState<Product[]>(defaultProducts);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // New product form
  const [newProduct, setNewProduct] = useState({
    name: "",
    category: "T-Shirts" as (typeof categories)[number],
    price: 450,
    stock: 50,
    description: "",
  });

  // Variant Inventory stock matrix (stored in localStorage)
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

    // Load custom products if any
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
      const matchesSearch =
        o.customerName.toLowerCase().includes(query) ||
        o.reference.toLowerCase().includes(query) ||
        o.phone.includes(query) ||
        o.email.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, searchQuery]);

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
    link.setAttribute("download", `urbanate-orders-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // WhatsApp Alert Generator
  const openWhatsAppCustomerAlert = (order: StoredOrder) => {
    const cleanPhone = order.phone.replace(/[^0-9]/g, "");
    const courierInfo = order.courier
      ? ` via ${order.courier} (Tracking: ${order.trackingNumber || "Assigned shortly"})`
      : "";
    const message = encodeURIComponent(
      `Hi ${order.customerName}! Your Urbanate Designs blanks order #${order.reference} has been marked as ${order.status}${courierInfo}. Thank you for manufacturing with Urbanate Designs Durban.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, "_blank");
  };

  // Product Operations
  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const created: Product = {
      id: String(Date.now()),
      slug: newProduct.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name: newProduct.name,
      price: Number(newProduct.price),
      category: newProduct.category,
      images: [],
      sizes: ["S", "M", "L", "XL", "2XL"],
      stock: Number(newProduct.stock),
      description: newProduct.description || "Premium blank garment, ready for screen-printing or embroidery.",
      createdAt: Date.now(),
      sold: 0,
    };
    const updated = [created, ...productList];
    setProductList(updated);
    localStorage.setItem("urbanate_custom_products", JSON.stringify(updated));
    setShowAddModal(false);
    setNewProduct({ name: "", category: "T-Shirts", price: 450, stock: 50, description: "" });
  };

  const handleUpdateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const updated = productList.map((p) => (p.id === editingProduct.id ? editingProduct : p));
    setProductList(updated);
    localStorage.setItem("urbanate_custom_products", JSON.stringify(updated));
    setEditingProduct(null);
  };

  const handleDeleteProduct = (productId: string) => {
    if (confirm("Are you sure you want to remove this blank garment?")) {
      const updated = productList.filter((p) => p.id !== productId);
      setProductList(updated);
      localStorage.setItem("urbanate_custom_products", JSON.stringify(updated));
    }
  };

  // Variant Stock Adjuster
  const updateVariantCount = (key: string, delta: number) => {
    const current = variantStock[key] ?? 20;
    const updated = Math.max(0, current + delta);
    const newStock = { ...variantStock, [key]: updated };
    setVariantStock(newStock);
    localStorage.setItem("urbanate_variant_stock", JSON.stringify(newStock));
  };

  // Financial Metrics
  const totalRevenue = orders.reduce((sum, o) => sum + (o.status === "Paid" ? o.total : 0), 0);
  const dispatchedCount = orders.filter((o) => o.status === "Dispatched").length;
  const pendingCount = orders.filter((o) => o.status === "Pending").length;
  const lowStockCount = productList.filter((p) => p.stock < 10).length;

  if (!authenticated) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center px-5">
        <div className="w-full rounded-3xl border border-border bg-surface p-8 text-center shadow-soft">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
            <Lock className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <h1 className="font-display mt-6 text-xl font-extrabold uppercase tracking-tight">Urbanate Admin</h1>
          <p className="mt-2 text-xs text-muted-foreground">Apparel Blanks Fulfillment & Stock Portal</p>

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
              Sign In
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-24 sm:pt-28 md:px-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Blanks Production & Fulfillment
          </span>
          <h1 className="font-display mt-2 text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">
            {BRAND_NAME}
          </h1>
          <p className="text-xs text-muted-foreground">{BRAND_ADDRESS}</p>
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
            View Store
          </Link>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Paid Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold">{formatPrice(totalRevenue)}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{orders.length} total orders recorded</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Awaiting Dispatch</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold">{pendingCount}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{dispatchedCount} dispatched via courier</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Active Blanks</span>
            <Package className="h-4 w-4 text-primary" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold">{productList.length}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Across {categories.length} blank categories</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Low Stock Alerts</span>
            <AlertTriangle className={cn("h-4 w-4", lowStockCount > 0 ? "text-rose-500" : "text-muted-foreground")} />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold">{lowStockCount}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Garments under 10 units in stock</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-border pb-px">
        {[
          { key: "orders", label: `Customer Orders (${orders.length})`, icon: ShoppingCart },
          { key: "inventory", label: "Variant Stock Matrix", icon: Layers },
          { key: "products", label: `Product Catalog (${productList.length})`, icon: Package },
          { key: "wholesale", label: "Wholesale & Bulk Tiers", icon: TrendingUp },
          { key: "settings", label: "Workshop Settings", icon: Settings },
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

      {/* TAB 1: ORDERS & COURIER FULFILLMENT */}
      {tab === "orders" && (
        <div className="mt-6 space-y-4">
          {/* Search & Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[260px] flex-1 sm:max-w-md">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by customer, phone, or URB- ref..."
                className="h-10 w-full rounded-full border border-border bg-surface pl-10 pr-4 text-xs outline-none focus:border-foreground"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {["All", "Paid", "Pending", "Dispatched", "Delivered"].map((st) => (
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
              <p className="mt-3 text-sm font-semibold">No orders found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Orders completed via Paystack / Card checkout will populate here automatically.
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
                          order.status === "Dispatched" && "border-blue-500/40 bg-blue-500/10 text-blue-600",
                          order.status === "Pending" && "border-amber-500/40 bg-amber-500/10 text-amber-600",
                          order.status === "Delivered" && "border-purple-500/40 bg-purple-500/10 text-purple-600"
                        )}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                        <option value="Dispatched">Dispatched</option>
                        <option value="Delivered">Delivered</option>
                      </select>

                      <button
                        onClick={() => openWhatsAppCustomerAlert(order)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-600 hover:bg-emerald-500/20"
                        title="Send WhatsApp tracking update to customer"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </button>

                      <button
                        onClick={() => setSelectedOrderForPrint(order)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
                        title="Print Packing Slip / Invoice"
                      >
                        <Printer className="h-3.5 w-3.5" /> Slip
                      </button>
                    </div>
                  </div>

                  {/* Order Details & Courier Waybill Input */}
                  <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Delivery Address
                      </p>
                      <p className="mt-1 text-xs leading-relaxed">{order.address}</p>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Garments Ordered
                      </p>
                      <ul className="mt-1 space-y-1.5 text-xs">
                        {order.items.map((it, idx) => (
                          <li key={idx} className="flex justify-between border-b border-border/50 pb-1">
                            <span>
                              <strong>{it.qty}x</strong> {it.name}{" "}
                              <span className="text-muted-foreground">
                                ({it.size}
                                {it.color ? ` · ${it.color}` : ""})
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
                          placeholder="Courier (e.g. Courier Guy, Paxi)"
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

      {/* TAB 2: VARIANT STOCK MATRIX (Sizes & Colors) */}
      {tab === "inventory" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-lg font-bold uppercase tracking-tight">Variant Stock Matrix</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Monitor and adjust blank inventory per size and color. Tap + / - to sync workshop stock counts.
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
                          Category: {p.category} · Price: {formatPrice(p.price)}
                        </p>
                      </div>
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
                        Total Stock: {p.stock} units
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

      {/* TAB 3: PRODUCT CATALOG MANAGER */}
      {tab === "products" && (
        <div className="mt-6 space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-muted-foreground">
              Manage your active blank garments, edit specs, or add new manufacturing styles.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-primary-foreground"
            >
              <Plus className="h-4 w-4" /> Add Blank Garment
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground uppercase tracking-wider">
                <tr>
                  <th className="p-4">Garment Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Base Unit Price</th>
                  <th className="p-4">Total Stock</th>
                  <th className="p-4">Sizes</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y border-border">
                {productList.map((p) => (
                  <tr key={p.id} className="hover:bg-background/50">
                    <td className="p-4 font-semibold">{p.name}</td>
                    <td className="p-4 text-muted-foreground">{p.category}</td>
                    <td className="p-4 font-bold">{formatPrice(p.price)}</td>
                    <td className="p-4">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                          p.stock < 10 ? "bg-rose-500/10 text-rose-500" : "bg-primary/10 text-primary"
                        )}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td className="p-4 text-muted-foreground font-mono text-[11px]">
                      {p.sizes?.join(", ") || "S, M, L, XL, 2XL"}
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingProduct(p)}
                        className="rounded p-1.5 text-muted-foreground hover:text-foreground"
                        title="Edit blank garment specs"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        className="rounded p-1.5 text-muted-foreground hover:text-destructive"
                        title="Delete product"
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
      )}

      {/* TAB 4: WHOLESALE & BULK DISCOUNT TIERS */}
      {tab === "wholesale" && (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-lg font-bold uppercase tracking-tight">Wholesale & Bulk Tiers</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Standard discount rules applied for local screen-printers, uniform suppliers, and brand manufacturers.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-background p-5">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase text-primary">
                  Tier 1 — Sample / Small Run
                </span>
                <p className="font-display mt-3 text-2xl font-black">1 – 9 Units</p>
                <p className="mt-1 text-xs font-semibold text-muted-foreground">Standard Retail Rate</p>
                <p className="mt-2 text-xs text-muted-foreground">Full retail price. Ideal for sample printing and sizing tests.</p>
              </div>

              <div className="rounded-xl border border-border bg-background p-5">
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase text-emerald-600">
                  Tier 2 — Brand Production
                </span>
                <p className="font-display mt-3 text-2xl font-black">10 – 49 Units</p>
                <p className="mt-1 text-xs font-semibold text-emerald-600">10% Wholesale Discount</p>
                <p className="mt-2 text-xs text-muted-foreground">Automatic volume price reduction at checkout.</p>
              </div>

              <div className="rounded-xl border border-border bg-background p-5">
                <span className="rounded-full bg-purple-500/10 px-3 py-1 text-[10px] font-bold uppercase text-purple-600">
                  Tier 3 — Factory Bulk
                </span>
                <p className="font-display mt-3 text-2xl font-black">50+ Units</p>
                <p className="mt-1 text-xs font-semibold text-purple-600">20% Manufacturing Rate</p>
                <p className="mt-2 text-xs text-muted-foreground">Direct factory run rate with free courier delivery across Durban.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: WORKSHOP SETTINGS */}
      {tab === "settings" && (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-bold uppercase tracking-tight">Workshop & Contact Info</h2>
          <p className="mt-1 text-xs text-muted-foreground">Live business configuration reflected across customer store.</p>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Manufacturing Brand</label>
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
                Current PIN is set to <strong className="font-mono text-foreground">{ADMIN_PIN}</strong> in the code. To update, edit the <code className="text-primary font-mono text-[11px]">ADMIN_PIN</code> constant at the top of <code className="text-primary font-mono text-[11px]">src/routes/admin.tsx</code>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD BLANK GARMENT */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-5 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold uppercase tracking-tight">Add Blank Garment</h2>
              <button onClick={() => setShowAddModal(false)} className="rounded p-1 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="mt-6 space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Garment Title</label>
                <input
                  required
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  placeholder="e.g. Heavyweight 240GSM Cotton Tee"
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
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Unit Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Initial Stock</label>
                  <input
                    type="number"
                    required
                    value={newProduct.stock}
                    onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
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
                  Save Blank
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT PRODUCT */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-5 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold uppercase tracking-tight">Edit Garment</h2>
              <button onClick={() => setEditingProduct(null)} className="rounded p-1 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateProduct} className="mt-6 space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Garment Title</label>
                <input
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Unit Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Total Stock</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.stock}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Specs / Description</label>
                <textarea
                  rows={3}
                  value={editingProduct.description}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-xs outline-none focus:border-foreground"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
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
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: PRINT PACKING SLIP / INVOICE */}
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


