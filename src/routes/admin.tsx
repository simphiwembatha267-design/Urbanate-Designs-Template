import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Package, ShoppingCart, DollarSign, Plus, Trash2, CheckCircle2, Clock, Lock } from "lucide-react";
import { products as defaultProducts, formatPrice, categories, type Product } from "@/data/products";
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

// Default security PIN (change this to whatever PIN you prefer)
const ADMIN_PIN = "1234";

interface StoredOrder {
  id: string;
  reference: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  items: { name: string; size: string; color?: string; qty: number; price: number }[];
  total: number;
  status: "Paid" | "Pending" | "Dispatched";
  createdAt: string;
}

function AdminDashboard() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [tab, setTab] = useState<"orders" | "products">("orders");

  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [productList, setProductList] = useState<Product[]>(defaultProducts);
  const [showAddModal, setShowAddModal] = useState(false);

  // New product form state
  const [newProduct, setNewProduct] = useState({
    name: "",
    category: "T-Shirts" as (typeof categories)[number],
    price: 450,
    stock: 50,
    description: "",
  });

  useEffect(() => {
    // Check if previously logged in this session
    if (sessionStorage.getItem("urbanate_admin_auth") === "true") {
      setAuthenticated(true);
    }

    // Load orders saved from checkout
    const savedOrders = localStorage.getItem("urbanate_orders");
    if (savedOrders) {
      try {
        setOrders(JSON.parse(savedOrders));
      } catch (e) {
        console.error("Failed to load orders", e);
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

  const updateOrderStatus = (orderId: string, newStatus: StoredOrder["status"]) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o));
    setOrders(updated);
    localStorage.setItem("urbanate_orders", JSON.stringify(updated));
  };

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
      description: newProduct.description || "Premium blank garment, ready for print or embroidery.",
      createdAt: Date.now(),
      sold: 0,
    };
    setProductList([created, ...productList]);
    setShowAddModal(false);
    setNewProduct({ name: "", category: "T-Shirts", price: 450, stock: 50, description: "" });
  };

  if (!authenticated) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center px-5">
        <div className="w-full rounded-3xl border border-border bg-surface p-8 text-center shadow-soft">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
            <Lock className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <h1 className="font-display mt-6 text-xl font-extrabold uppercase tracking-tight">Urbanate Admin</h1>
          <p className="mt-2 text-xs text-muted-foreground">Enter your admin PIN to view orders and catalog.</p>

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
              className="h-12 w-full rounded-full bg-primary text-xs font-semibold uppercase tracking-[0.2em] text-primary-foreground"
            >
              Sign in
            </button>
          </form>
        </div>
      </div>
    );
  }

  const totalRevenue = orders.reduce((sum, o) => sum + (o.status === "Paid" ? o.total : 0), 0);

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-28 pt-28 md:px-10 md:pt-36">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="eyebrow text-muted-foreground">Admin Portal</p>
          <h1 className="display-xl text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">
            Urbanate Designs
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              sessionStorage.removeItem("urbanate_admin_auth");
              setAuthenticated(false);
            }}
            className="rounded-full border border-border px-5 py-2 text-xs uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground"
          >
            Log out
          </button>
          <Link
            to="/"
            className="rounded-full bg-primary px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-primary-foreground"
          >
            View Store
          </Link>
        </div>
      </div>

      {/* Metrics */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs uppercase tracking-[0.16em]">Paid Revenue</span>
            <DollarSign className="h-4 w-4" />
          </div>
          <p className="font-display mt-3 text-2xl font-extrabold">{formatPrice(totalRevenue)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs uppercase tracking-[0.16em]">Total Orders</span>
            <ShoppingCart className="h-4 w-4" />
          </div>
          <p className="font-display mt-3 text-2xl font-extrabold">{orders.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs uppercase tracking-[0.16em]">Catalog Items</span>
            <Package className="h-4 w-4" />
          </div>
          <p className="font-display mt-3 text-2xl font-extrabold">{productList.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-10 flex gap-4 border-b border-border">
        <button
          onClick={() => setTab("orders")}
          className={cn(
            "pb-3 text-xs uppercase tracking-[0.2em] transition-colors",
            tab === "orders" ? "border-b-2 border-foreground font-bold text-foreground" : "text-muted-foreground",
          )}
        >
          Customer Orders ({orders.length})
        </button>
        <button
          onClick={() => setTab("products")}
          className={cn(
            "pb-3 text-xs uppercase tracking-[0.2em] transition-colors",
            tab === "products" ? "border-b-2 border-foreground font-bold text-foreground" : "text-muted-foreground",
          )}
        >
          Product Catalog ({productList.length})
        </button>
      </div>

      {/* Orders View */}
      {tab === "orders" && (
        <div className="mt-6">
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
              No orders received yet. Completed Paystack orders will appear here automatically.
            </div>
          ) : (
            <div className="grid gap-4">
              {orders.map((order) => (
                <div key={order.id} className="rounded-2xl border border-border bg-surface p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                    <div>
                      <p className="font-display text-base font-bold">{order.customerName}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.phone} · {order.email} · Ref: <span className="font-mono">{order.reference}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-display text-lg font-extrabold">{formatPrice(order.total)}</span>
                      <select
                        value={order.status}
                        onChange={(e) => updateOrderStatus(order.id, e.target.value as StoredOrder["status"])}
                        className="rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold uppercase tracking-wider outline-none"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                        <option value="Dispatched">Dispatched</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap justify-between gap-4 text-xs">
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-muted-foreground">Delivery Address</p>
                      <p className="mt-1">{order.address}</p>
                    </div>
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-muted-foreground">Items Ordered</p>
                      <ul className="mt-1 space-y-1">
                        {order.items.map((item, idx) => (
                          <li key={idx}>
                            {item.qty}x {item.name} (Size: {item.size}
                            {item.color ? `, Color: ${item.color}` : ""}) — {formatPrice(item.price * item.qty)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Products View */}
      {tab === "products" && (
        <div className="mt-6">
          <div className="mb-6 flex justify-end">
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-xs uppercase tracking-[0.18em] text-primary-foreground"
            >
              <Plus className="h-4 w-4" /> Add Blank Garment
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface text-muted-foreground uppercase tracking-wider">
                <tr>
                  <th className="p-4">Product Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {productList.map((p) => (
                  <tr key={p.id} className="hover:bg-surface/50">
                    <td className="p-4 font-semibold">{p.name}</td>
                    <td className="p-4 text-muted-foreground">{p.category}</td>
                    <td className="p-4 font-bold">{formatPrice(p.price)}</td>
                    <td className="p-4">{p.stock} units</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => setProductList(productList.filter((item) => item.id !== p.id))}
                        className="rounded p-1 text-muted-foreground hover:text-destructive"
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

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-5 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 shadow-2xl">
            <h2 className="font-display text-xl font-bold uppercase tracking-tight">Add Blank Garment</h2>
            <form onSubmit={handleAddProduct} className="mt-6 space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Product Name</label>
                <input
                  required
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  placeholder="e.g. Heavyweight 240GSM Blank Tee"
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                />
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Category</label>
                <select
                  value={newProduct.category}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, category: e.target.value as (typeof categories)[number] })
                  }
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
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-4 text-xs outline-none focus:border-foreground"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Stock Qty</label>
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
    </div>
  );
}
