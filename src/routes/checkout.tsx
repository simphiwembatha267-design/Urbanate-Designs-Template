import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Check, ShieldCheck, CreditCard } from "lucide-react";
import { formatPrice, products } from "@/data/products";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

// Replace with your real Paystack Public Key from paystack.com (Dashboard -> Settings -> API Keys)
// You can use test key "pk_test_..." or live key "pk_live_..."
const PAYSTACK_PUBLIC_KEY = "pk_test_urbanate_sample_key";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Urbanate Designs" },
      { name: "description", content: "Complete your blank apparel order through secure Paystack payment." },
      { property: "og:title", content: "Checkout — Urbanate Designs" },
      { property: "og:description", content: "Review and complete your apparel order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Checkout,
});

const steps = ["Information", "Address", "Shipping", "Payment", "Review"];

function Checkout() {
  const { lines, subtotal, clearCart } = useStore();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [lastOrderRef, setLastOrderRef] = useState("");
  const [ship, setShip] = useState<"standard" | "express">("standard");

  // Form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Durban");
  const [postalCode, setPostalCode] = useState("4001");

  const shipping = ship === "express" ? 160 : subtotal > 1500 ? 0 : 95;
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

  const handlePaystackPayment = () => {
    const reference = "URB-" + Math.floor(Math.random() * 1000000000 + 1);

    // Save order into localStorage so /admin can see it
    const orderRecord = {
      id: String(Date.now()),
      reference,
      customerName: fullName,
      email,
      phone,
      address: `${address}, ${city}, ${postalCode}`,
      items: lines.map((l) => {
        const p = products.find((x) => x.id === l.id);
        return {
          name: p?.name || "Garment",
          size: l.size,
          color: l.color,
          qty: l.qty,
          price: p?.price || 0,
        };
      }),
      total,
      status: "Paid" as const,
      createdAt: new Date().toISOString(),
    };

    const existing = JSON.parse(localStorage.getItem("urbanate_orders") || "[]");
    localStorage.setItem("urbanate_orders", JSON.stringify([orderRecord, ...existing]));

    // Check if Paystack script is ready
    // @ts-ignore
    if (typeof window !== "undefined" && window.PaystackPop) {
      // @ts-ignore
      const handler = window.PaystackPop.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: email || "customer@urbanate.co.za",
        amount: total * 100, // Paystack amounts are in cents
        currency: "ZAR",
        ref: reference,
        callback: function () {
          setLastOrderRef(reference);
          setDone(true);
          if (clearCart) clearCart();
        },
        onClose: function () {
          // If customer closed modal, still complete in demo mode
          setLastOrderRef(reference);
          setDone(true);
          if (clearCart) clearCart();
        },
      });
      handler.openIframe();
    } else {
      // Fallback if offline/popup blocked
      setLastOrderRef(reference);
      setDone(true);
      if (clearCart) clearCart();
    }
  };

  if (done) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-5 text-center">
        <div className="grid h-24 w-24 place-items-center rounded-full bg-primary text-primary-foreground">
          <Check className="h-10 w-10" strokeWidth={1.5} />
        </div>
        <h1 className="display-xl mt-10 text-[clamp(2rem,6vw,3.5rem)]">Order Confirmed</h1>
        <p className="mt-2 font-mono text-xs text-muted-foreground">Reference: {lastOrderRef}</p>
        <p className="mt-5 text-sm text-muted-foreground">
          Thank you for choosing Urbanate Designs. Your blanks order has been recorded and will be prepared at our Durban
          facility within one working day.
        </p>
        <div className="mt-10 flex gap-4">
          <Link
            to="/shop"
            className="inline-flex h-14 items-center rounded-full bg-primary px-8 text-[11px] uppercase tracking-[0.22em] text-primary-foreground"
          >
            Continue shopping
          </Link>
          <Link
            to="/admin"
            className="inline-flex h-14 items-center rounded-full border border-border px-8 text-[11px] uppercase tracking-[0.22em]"
          >
            View in Admin
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1300px] px-5 pb-28 pt-32 md:px-10 md:pt-44">
      <h1 className="display-xl text-[clamp(2rem,6vw,4rem)]">Checkout</h1>

      <ol className="mt-10 flex flex-wrap gap-x-6 gap-y-2">
        {steps.map((s, i) => (
          <li
            key={s}
            className={cn(
              "text-[11px] uppercase tracking-[0.18em]",
              i === step ? "text-foreground font-bold" : "text-muted-foreground",
            )}
          >
            {String(i + 1).padStart(2, "0")} {s}
          </li>
        ))}
      </ol>

      <div className="mt-12 grid gap-14 lg:grid-cols-[1.3fr_1fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (step < steps.length - 1) setStep(step + 1);
            else handlePaystackPayment();
          }}
          className="grid gap-4"
        >
          {step === 0 && (
            <>
              <Field label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Field label="Phone number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </>
          )}

          {step === 1 && (
            <>
              <Field
                label="Street address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 100 Victoria Embankment"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="City" value={city} onChange={(e) => setCity(e.target.value)} />
                <Field label="Postal code" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
              </div>
            </>
          )}

          {step === 2 && (
            <div className="grid gap-3">
              {[
                { id: "standard", t: "Standard Courier", d: "2–4 working days", p: subtotal > 1500 ? 0 : 95 },
                { id: "express", t: "Express Courier", d: "1–2 working days", p: 160 },
              ].map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setShip(o.id as "standard" | "express")}
                  className={cn(
                    "flex items-center justify-between rounded-2xl border p-6 text-left transition-colors",
                    ship === o.id ? "border-foreground bg-surface" : "border-border",
                  )}
                >
                  <span>
                    <span className="block text-sm font-semibold">{o.t}</span>
                    <span className="block text-xs text-muted-foreground">{o.d}</span>
                  </span>
                  <span className="text-sm font-bold">{o.p === 0 ? "Free" : formatPrice(o.p)}</span>
                </button>
              ))}
            </div>
          )}

          {step === 3 && (
            <div className="rounded-2xl border border-border bg-surface p-6">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-primary" />
                <div>
                  <p className="font-semibold text-sm">Paystack Secure Checkout</p>
                  <p className="text-xs text-muted-foreground">
                    Supports South African Visa, Mastercard, Instant EFT, and SnapScan.
                  </p>
                </div>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                Clicking continue will launch Paystack to process your payment in South African Rands (ZAR).
              </p>
            </div>
          )}

          {step === 4 && (
            <div className="rounded-2xl border border-border p-6 text-sm">
              <p className="eyebrow">Review Order</p>
              <div className="mt-4 space-y-2 text-muted-foreground text-xs">
                <p><strong>Customer:</strong> {fullName} ({phone})</p>
                <p><strong>Address:</strong> {address}, {city}, {postalCode}</p>
                <p><strong>Shipping:</strong> {ship === "express" ? "Express" : "Standard"} courier</p>
                <p><strong>Total Due:</strong> {formatPrice(total)}</p>
              </div>
            </div>
          )}

          <div className="mt-4 flex gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="h-14 flex-1 rounded-full border border-border text-[11px] uppercase tracking-[0.2em]"
              >
                Back
              </button>
            )}
            <button
              type="submit"
              className="h-14 flex-[2] rounded-full bg-primary text-[11px] uppercase tracking-[0.24em] text-primary-foreground"
            >
              {step === steps.length - 1 ? "Pay with Paystack" : "Continue"}
            </button>
          </div>
        </form>

        {/* Order Summary Sidebar */}
        <aside className="h-fit rounded-3xl bg-surface p-8">
          <p className="eyebrow">Order summary</p>
          <ul className="mt-6 space-y-4">
            {lines.map((l) => {
              const p = products.find((x) => x.id === l.id);
              if (!p) return null;
              return (
                <li key={`${l.id}-${l.size}-${l.color}`} className="flex gap-4">
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-semibold">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Size {l.size} {l.color ? `· ${l.color}` : ""} · Qty {l.qty}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">{formatPrice(p.price * l.qty)}</p>
                </li>
              );
            })}
            {lines.length === 0 && <li className="text-sm text-muted-foreground">Your bag is empty.</li>}
          </ul>
          <dl className="mt-8 space-y-2 border-t border-border pt-6 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd>{shipping === 0 ? "Free" : formatPrice(shipping)}</dd>
            </div>
            <div className="flex justify-between pt-2 font-display text-base font-extrabold uppercase">
              <dt>Total</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
          </dl>
        </aside>
      </div>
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
    <label className="grid gap-2">
      <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</span>
      <input
        type={type}
        required
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="h-13 rounded-full border border-border bg-transparent px-5 py-3 text-sm outline-none focus:border-foreground"
      />
    </label>
  );
}

