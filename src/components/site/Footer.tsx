import { Link } from "@tanstack/react-router";
import { LogoMark } from "./Logo";
import { WHATSAPP_LINK } from "@/data/products";

const groups = [
  {
    title: "Shop",
    links: [
      { label: "All Products", to: "/shop" },
      { label: "New Arrivals", to: "/shop" },
      { label: "Collections", to: "/collections" },
      { label: "Wishlist", to: "/wishlist" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Contact", to: "/contact" },
      { label: "Delivery Information", to: "/policies/delivery" },
      { label: "Returns Policy", to: "/policies/returns" },
      { label: "Account", to: "/account" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", to: "/about" },
      { label: "Privacy Policy", to: "/policies/privacy" },
      { label: "Terms & Conditions", to: "/policies/terms" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-[1600px] px-5 py-8 md:px-10 md:py-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="flex items-center gap-3">
            <LogoMark className="h-10 w-10" />
            <div>
              <p className="text-sm font-semibold">Your Brand Clothing</p>
              <p className="mt-1 text-xs text-muted-foreground">Apparel blanks</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-5 sm:gap-10">
            {groups.map((g) => (
              <nav key={g.title} aria-label={g.title}>
                <h3 className="eyebrow">{g.title}</h3>
                <ul className="mt-3 space-y-2">
                  {g.links.map((l) => (
                    <li key={l.label}>
                      <Link to={l.to} className="link-underline text-xs text-muted-foreground hover:text-foreground">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          <p>© {new Date().getFullYear()} Your Brand Clothing · Apparel blanks</p>
          <a href={WHATSAPP_LINK} className="link-underline">WhatsApp</a>
        </div>
      </div>
    </footer>
  );
}
