import type { CSSProperties } from "react";
import { addCloudCategory } from "@/lib/supabase-db";

export type ColorVariant = {
  name: string;
  hex: string;
  secondaryHex?: string;
  secondaryPattern?: "camo";
  image?: string;
  border?: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  price: number;
  category: (typeof categories)[number] | string;
  images: string[];
  colorVariants?: ColorVariant[];
  badge?: "New" | "Best Seller" | "Low Stock";
  sizes: string[];
  stock: number;
  description: string;
  createdAt: number;
  sold: number;
  onSale?: boolean;
  salePrice?: number;
  productType?: "blank" | "original";
};

export const categories = [
  "T-Shirts",
  "Vests",
  "Hoodies",
  "Jackets",
  "Trousers",
  "Beanies",
] as const;

// 15 curated blank colors + split double-color options
export const BLANK_COLOR_PALETTE: ColorVariant[] = [
  { name: "Ash Black", hex: "#1F1F1F", border: "border-neutral-800" },
  { name: "Black", hex: "#111111", border: "border-neutral-800" },
  { name: "Heather Grey", hex: "#B8BCC2", border: "border-neutral-400" },
  { name: "Cement", hex: "#8E9297", border: "border-neutral-500" },
  { name: "Shadow", hex: "#52565B", border: "border-neutral-600" },
  { name: "Navy", hex: "#0E1D38", border: "border-neutral-800" },
  { name: "Forest Green", hex: "#1B332A", border: "border-neutral-800" },
  { name: "Red", hex: "#E11D2A", border: "border-red-700" },
  { name: "Purple", hex: "#7C1FE2", border: "border-purple-700" },
  { name: "Baby Blue", hex: "#C8DDE5", border: "border-neutral-300" },
  { name: "Mauve", hex: "#784457", border: "border-neutral-700" },
  { name: "Deep Pink", hex: "#F7A8B8", border: "border-neutral-300" },
  { name: "White", hex: "#FFFFFF", border: "border-neutral-300" },
  { name: "Sand", hex: "#D4C5B2", border: "border-neutral-400" },
  { name: "Olive", hex: "#63662A", border: "border-neutral-700" },
  {
    name: "Black & White",
    hex: "#111111",
    secondaryHex: "#FFFFFF",
    border: "border-neutral-400",
  },
  {
    name: "White & Camo",
    hex: "#FFFFFF",
    secondaryHex: "#4B5320",
    secondaryPattern: "camo",
    border: "border-neutral-400",
  },
];

const CAMO_PATTERN =
  "radial-gradient(circle at 25% 30%, #2d3822 0 18%, transparent 19%), " +
  "radial-gradient(circle at 75% 25%, #6e5f44 0 20%, transparent 21%), " +
  "radial-gradient(circle at 60% 70%, #1f2419 0 22%, transparent 23%), " +
  "radial-gradient(circle at 30% 78%, #827858 0 18%, transparent 19%), " +
  "#4b5320";

export function getColorSwatchStyle(color?: Partial<ColorVariant>): CSSProperties {
  const primary = color?.hex || "#111111";

  if (color?.secondaryPattern === "camo") {
    return {
      background: `linear-gradient(135deg, ${primary} 0%, ${primary} 50%, transparent 50%), ${CAMO_PATTERN}`,
    };
  }

  if (color?.secondaryHex) {
    return {
      background: `linear-gradient(135deg, ${primary} 0%, ${primary} 50%, ${color.secondaryHex} 50%, ${color.secondaryHex} 100%)`,
    };
  }

  return { backgroundColor: primary };
}

export const DEFAULT_BLANK_COLORS: ColorVariant[] = [
  { name: "Black", hex: "#111111", border: "border-neutral-800" },
  { name: "White", hex: "#FFFFFF", border: "border-neutral-300" },
];

export const products: Product[] = [
  {
    id: "2",
    slug: "classic-blank-t-shirt",
    name: "Classic Blank T-Shirt",
    price: 490,
    category: "T-Shirts",
    productType: "blank",
    images: [],
    colorVariants: [
      { name: "Black", hex: "#111111", border: "border-neutral-800" },
      { name: "White", hex: "#FFFFFF", border: "border-neutral-300" },
      { name: "Heather Grey", hex: "#B8BCC2", border: "border-neutral-400" },
      { name: "Ash Black", hex: "#1F1F1F", border: "border-neutral-800" },
      { name: "Forest Green", hex: "#1B332A", border: "border-neutral-800" },
      { name: "Red", hex: "#E11D2A", border: "border-red-700" },
    ],
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: 42,
    description: "A clean, undecorated 240GSM T-shirt blank, ready for your label, screen print, or embroidery.",
    createdAt: 6,
    sold: 640,
  },
  {
    id: "3",
    slug: "essential-blank-vest",
    name: "Essential Blank Vest",
    price: 550,
    category: "Vests",
    productType: "blank",
    images: [],
    colorVariants: [
      { name: "Black", hex: "#111111", border: "border-neutral-800" },
      { name: "White", hex: "#FFFFFF", border: "border-neutral-300" },
      { name: "Heather Grey", hex: "#B8BCC2", border: "border-neutral-400" },
    ],
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: 19,
    description: "An undecorated heavyweight vest blank, ready to customize with your own branding.",
    createdAt: 3,
    sold: 180,
  },
  {
    id: "5",
    slug: "pullover-blank-hoodie",
    name: "Pullover Blank Hoodie",
    price: 790,
    category: "Hoodies",
    productType: "blank",
    images: [],
    colorVariants: [
      { name: "Ash Black", hex: "#1F1F1F", border: "border-neutral-800" },
      { name: "Black", hex: "#111111", border: "border-neutral-800" },
      { name: "Heather Grey", hex: "#B8BCC2", border: "border-neutral-400" },
      { name: "Navy", hex: "#0E1D38", border: "border-neutral-800" },
      { name: "Forest Green", hex: "#1B332A", border: "border-neutral-800" },
      { name: "Red", hex: "#E11D2A", border: "border-red-700" },
    ],
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: 21,
    description: "450GSM heavyweight plain pullover hoodie blank, ready for direct-to-garment, puff print, embroidery, or retail resale.",
    createdAt: 5,
    sold: 140,
  },
  {
    id: "1",
    slug: "everyday-blank-jacket",
    name: "Everyday Blank Jacket",
    price: 1290,
    category: "Jackets",
    productType: "blank",
    images: [],
    colorVariants: [
      { name: "Black", hex: "#111111", border: "border-neutral-800" },
      { name: "Cement", hex: "#8E9297", border: "border-neutral-500" },
      { name: "Shadow", hex: "#52565B", border: "border-neutral-600" },
      { name: "Olive", hex: "#63662A", border: "border-neutral-700" },
    ],
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: 14,
    description: "An undecorated canvas workwear jacket blank, ready to carry your custom woven label or hardware.",
    createdAt: 4,
    sold: 210,
  },
  {
    id: "6",
    slug: "relaxed-blank-trousers",
    name: "Relaxed Blank Trousers",
    price: 520,
    category: "Trousers",
    productType: "blank",
    images: [],
    colorVariants: [
      { name: "Black", hex: "#111111", border: "border-neutral-800" },
      { name: "Shadow", hex: "#52565B", border: "border-neutral-600" },
      { name: "Sand", hex: "#D4C5B2", border: "border-neutral-400" },
    ],
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: 33,
    description: "A relaxed carpenter trouser blank with double-knee panels, ready for your brand's finishing.",
    createdAt: 2,
    sold: 95,
  },
  {
    id: "4",
    slug: "rib-knit-beanie",
    name: "Rib Knit Beanie",
    price: 390,
    category: "Beanies",
    productType: "blank",
    images: [],
    colorVariants: [
      { name: "Black", hex: "#111111", border: "border-neutral-800" },
      { name: "Heather Grey", hex: "#B8BCC2", border: "border-neutral-400" },
      { name: "Navy", hex: "#0E1D38", border: "border-neutral-800" },
      { name: "Forest Green", hex: "#1B332A", border: "border-neutral-800" },
    ],
    sizes: ["One Size"],
    stock: 24,
    description: "A 100% acrylic rib knit beanie blank, ready for your woven patch or direct embroidery.",
    createdAt: 1,
    sold: 320,
  },
];

export function getLiveProducts(): Product[] {
  if (typeof window === "undefined") return products;
  try {
    const raw = window.localStorage.getItem("urbanate_custom_products");
    if (raw) {
      const parsed = JSON.parse(raw) as Product[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fallback
  }
  return products;
}

export function getLiveCategories(): string[] {
  const base = [...categories] as string[];
  if (typeof window === "undefined") return base;
  try {
    const raw = window.localStorage.getItem("urbanate_custom_categories");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const c of parsed) {
          if (typeof c === "string" && c.trim() && !base.includes(c.trim())) {
            base.push(c.trim());
          }
        }
      }
    }
    // Also include any categories present on custom products
    const liveProducts = getLiveProducts();
    for (const p of liveProducts) {
      if (p.category && typeof p.category === "string" && !base.includes(p.category.trim())) {
        base.push(p.category.trim());
      }
    }
  } catch {
    // fallback
  }
  return base;
}

export function saveCustomCategory(categoryName: string): string[] {
  const trimmed = categoryName.trim();
  if (!trimmed) return getLiveCategories();
  const current = getLiveCategories();
  if (!current.includes(trimmed)) {
    current.push(trimmed);
  }
  if (typeof window !== "undefined") {
    try {
      const customOnly = current.filter((c) => !(categories as readonly string[]).includes(c));
      window.localStorage.setItem("urbanate_custom_categories", JSON.stringify(customOnly));
      window.dispatchEvent(new Event("urbanate_custom_products_updated"));
    } catch {
      // ignore
    }
  }
  // Async sync with cloud database
  addCloudCategory(trimmed).catch(() => {});
  return current;
}

export const findProduct = (slug: string) => {
  const live = getLiveProducts();
  return (
    live.find((p) => p.slug === slug || p.id === slug) ??
    products.find((p) => p.slug === slug)
  );
};

export const formatPrice = (v: number) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(v);

export const BRAND_NAME = "Urbanate Designs";
export const BRAND_ADDRESS = "Explanade Caltex Garage, Durban Central, Durban, 4002";
export const WHATSAPP = "+27 72 719 8738";
export const WHATSAPP_LINK = "https://wa.me/27727198738";







