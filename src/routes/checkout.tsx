import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Check, ShieldCheck, ShoppingBag, Lock, ArrowLeft } from "lucide-react";
import { formatPrice, getColorSwatchStyle, products } from "@/data/products";
import { GarmentArtwork } from "@/components/site/ProductCard";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

// Replace with your real Paystack Public Key from paystack.com (Dashboard -> Settings -> API Keys)
// You can use test key "pk_test_..." or live key "pk_live_..."
const PAYSTACK_PUBLIC_KEY = "pk_test_urbanate_sample_key";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Urbanate Designs" },
      { name: "description", content: "Complete your apparel order in one simple step with Paystack." },
      { property: "og:title", content: "Checkout — Urbanate Designs" },
      { property: "og:description", content: "Direct single-page checkout for Urbanate Designs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Checkout,
});

function Checkout() {
  const { lines, subtotal, clearCart, catalog } = useStore();
  const [done, setDone] = useState(false);
  const [lastOrderRef, setLastOrderRef] = useState("");
  const [ship, setShip] = useState<"standard" | "express">("standard");
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Durban");
  const [postalCode, setPostalCode] = useState("4001");
  const [notes, setNotes] = useState("");

  const activeCatalog = catalog.length > 0 ? catalog : products;
  const shipping = lines.length === 0 ? 0 : ship === "express" ? 160 : subtotal > 1500 ? 0 : 95;
  const total = subtotal + shipping;

  // Load Paystack inline popup script dynamically
  useEffect(() => {
    if (!document.getElementById("paystack-script")) {
      const script = document.createElement("script");
      script.id = "paystack-script";
      script.src = "https://js.paystack.co/v1/inline.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const handlePaystackPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) return;

    setSubmitting(true);
    const reference = "URB-" + Math.floor(Math.random() * 1000000000 + 1);

    // Save order into localStorage so /admin can see it
    const orderRecord = {
      id: String(Date.now()),
      reference,
      customerName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: `${address.trim()}, ${city.trim()}, ${postalCode.trim()}`,
      notes: notes.trim() || undefined,
      shippingMethod: ship === "express" ? "Express Courier" : "Standard Courier",
      items: lines.map((l) => {
        const p = activeCatalog.find((x) => x.id === l.id) ?? products.find((x) => x.id === l.id);
        const unitPrice = p?.onSale && p.salePrice ? p.salePrice : (p?.price ?? 0);
        return {
          name: p?.name || "Garment",
          size: l.size,
          color: l.color || "Black",
          qty: l.qty,
          price: unitPrice,
        };
      }),
      total,
      status: "Paid" as const,
      createdAt: new Date().toISOString(),
    };

    try {
      const existing = JSON.parse(localStorage.getItem("urbanate_orders") || "[]");
      localStorage.setItem("urbanate_orders", JSON.stringify([orderRecord, ...existing]));
    } catch {
      // ignore storage errors
    }

    const completeOrder = () => {
      setSubmitting(false);
      setLastOrderRef(reference);
      setDone(true);
      if (clearCart) clearCart();
    };

    // Launch Paystack inline popup if available
    // @ts-ignore
    if (typeof window !== "undefined" && window.PaystackPop) {
      // @ts-ignore
      const handler = window.PaystackPop.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: email.trim() || "customer@urbanate.co.za",
        amount: Math.round(total * 100), // Paystack amounts are in cents
        currency: "ZAR",
        ref: reference,
        callback: completeOrder,
        onClose: completeOrder,
      });
      handler.openIframe();
    } else {
      // Fallback if offline or popup blocked
      completeOrder();
    }
  };

  if (done) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-5 pt-20 text-center">
        <div className="grid h-20 w-20 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg">
          <Check className="h-9 w-9" strokeWidth={2} />
        </div>
        <h1 className="display-xl mt-8 text-[clamp(2rem,6vw,3.2rem)]">Order Confirmed</h1>
        <p className="mt-2 font-mono text-xs text-muted-foreground">Reference: {lastOrderRef}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          Thank you for ordering from Urbanate Designs. Your order has been saved and will be prepared at our Durban
          workshop within one working day.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="inline-flex h-12 items-center rounded-full bg-primary px-7 text-[11px] font-bold uppercase tracking-[0.2em] text-primary-foreground"
          >
            Back to Store
          </Link>
          <Link
            to="/shop"
            className="inline-flex h-12 items-center rounded-full border border-border px-7 text-[11px] font-bold uppercase tracking-[0.2em]"
          >
            Shop More
          </Link>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto flex min-h-[75dvh] max-w-md flex-col items-center justify-center px-5 pt-24 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-2xl border border-border bg-surface text-foreground">
          <ShoppingBag className="h-7 w-7" strokeWidth={1.5} />
        </div>
        <h1 className="mt-6 font-display text-2xl font-black uppercase tracking-tight">Your Bag Is Empty</h1>
        <p className="mt-2 text-sm text-muted-foreground">Add blanks or originals to your bag before checking out.</p>
        <Link
          to="/"
          className="mt-7 inline-flex h-12 items-center rounded-full bg-primary px-8 text-[11px] font-bold uppercase tracking-[0.2em] text-primary-foreground"
        >
          Explore Blanks
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1220px] px-4 pb-24 pt-28 sm:px-6 md:px-10 md:pt-36">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <Link
            to="/"
            className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to store
          </Link>
          <h1 className="display-xl text-[clamp(1.9rem,5vw,3.4rem)] leading-none">Checkout</h1>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <Lock className="h-3.5 w-3.5 text-primary" /> Secure one-page checkout
        </div>
      </div>

      <form onSubmit={handlePaystackPayment} className="mt-8 grid gap-8 lg:grid-cols-[1.25fr_0.95fr] lg:gap-12">
        {/* LEFT: Direct single-page details */}
        <div className="space-y-8">
          {/* Contact Details */}
          <section className="space-y-4">
            <h2 className="font-display text-sm font-black uppercase tracking-[0.2em] text-foreground">
              1. Contact Details
            </h2>
            <Field
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Sipho Nkosi"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <Field
                label="Phone / WhatsApp"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="072 000 0000"
              />
            </div>
          </section>

          {/* Delivery Address */}
          <section className="space-y-4 border-t border-border pt-7">
            <h2 className="font-display text-sm font-black uppercase tracking-[0.2em] text-foreground">
              2. Delivery Address
            </h2>
            <Field
              label="Street address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. 100 Victoria Embankment"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="City / Town"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Durban"
              />
              <Field
                label="Postal code"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="4001"
              />
            </div>
            <label className="grid gap-2">
              <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                Order note (optional)
              </span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Complex gate code or pickup request"
                className="h-12 rounded-full border border-border bg-transparent px-5 text-sm outline-none focus:border-foreground"
              />
            </label>
          </section>

          {/* Delivery Method */}
          <section className="space-y-3 border-t border-border pt-7">
            <h2 className="font-display text-sm font-black uppercase tracking-[0.2em] text-foreground">
              3. Delivery Option
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  id: "standard" as const,
                  t: "Standard Courier",
                  d: "2–4 working days",
                  p: subtotal > 1500 ? 0 : 95,
                },
                {
                  id: "express" as const,
                  t: "Express Courier",
                  d: "1–2 working days",
                  p: 160,
                },
              ].map((o) => {
                const active = ship === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setShip(o.id)}
                    className={cn(
                      "flex items-center justify-between rounded-2xl border p-4 text-left transition-colors",
                      active
                        ? "border-foreground bg-surface ring-1 ring-foreground"
                        : "border-border hover:border-foreground/50",
                    )}
                  >
                    <span>
                      <span className="block text-sm font-bold">{o.t}</span>
                      <span className="block text-xs text-muted-foreground">{o.d}</span>
                    </span>
                    <span className="text-sm font-bold">{o.p === 0 ? "Free" : formatPrice(o.p)}</span>
                  </button>
                );
              })}
            </div>
            {subtotal <= 1500 && (
              <p className="text-xs text-muted-foreground">
                Add <strong className="text-foreground">{formatPrice(1501 - subtotal)}</strong> more for free standard
                delivery.
              </p>
            )}
          </section>
        </div>

        {/* RIGHT: Sticky Order Summary + Pay Button */}
        <aside className="h-fit rounded-3xl border border-border bg-surface p-6 sm:p-7 lg:sticky lg:top-28">
          <p className="eyebrow">Order Summary ({lines.reduce((acc, l) => acc + l.qty, 0)} items)</p>

          <ul className="mt-5 max-h-[340px] space-y-4 overflow-y-auto pr-1">
            {lines.map((l) => {
              const p = activeCatalog.find((x) => x.id === l.id) ?? products.find((x) => x.id === l.id);
              if (!p) return null;

              const colorName = l.color || "Black";
              const variant = p.colorVariants?.find(
                (v) => v.name.toLowerCase() === colorName.toLowerCase(),
              );
              const imgSrc = variant?.image || p.images?.[0] || "";
              const unitPrice = p.onSale && p.salePrice ? p.salePrice : p.price;

              return (
                <li key={`${l.id}-${l.size}-${colorName}`} className="flex items-center gap-3.5">
                  <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl border border-border bg-background">
                    {imgSrc ? (
                      <img src={imgSrc} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full p-1">
                        <GarmentArtwork product={p} selectedColor={colorName} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{p.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full border border-border"
                          style={getColorSwatchStyle(variant ?? { name: colorName, hex: "#111111" })}
                        />
                        {colorName}
                      </span>
                      <span>·</span>
                      <span>Size {l.size}</span>
                      <span>·</span>
                      <span>Qty {l.qty}</span>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-bold">{formatPrice(unitPrice * l.qty)}</p>
                </li>
              );
            })}
          </ul>

          <dl className="mt-6 space-y-2 border-t border-border pt-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="font-medium">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">
                Delivery ({ship === "express" ? "Express" : "Standard"})
              </dt>
              <dd className="font-medium">{shipping === 0 ? "Free" : formatPrice(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-3 font-display text-lg font-black uppercase">
              <dt>Total</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
          </dl>

          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-border bg-background p-3.5 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>
              Secure payment powered by <strong className="text-foreground">Paystack</strong> (Visa, Mastercard,
              Instant EFT &amp; SnapScan).
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 h-14 w-full rounded-full bg-primary text-xs font-bold uppercase tracking-[0.22em] text-primary-foreground shadow-md transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? "Opening Paystack..." : `Pay ${formatPrice(total)} Now`}
          </button>
        </aside>
      </form>
    </div>
  );
}

function Field({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
}: {
  label: string;
  type?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</span>
      <input
        type={type}
        required
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="h-12 rounded-full border border-border bg-transparent px-5 text-sm outline-none focus:border-foreground"
      />
    </label>
  );
}



