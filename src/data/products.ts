export type Product = {
  id: string;
  slug: string;
  name: string;
  price: number;
  category: (typeof categories)[number];
  images: string[];
  badge?: "New" | "Best Seller" | "Low Stock";
  sizes: string[];
  stock: number;
  description: string;
  createdAt: number;
  sold: number;
  onSale?: boolean;
  salePrice?: number;
};

export const categories = ["T-Shirts", "Vests", "Hoodies", "Jackets", "Trousers", "Beanies"] as const;

export const products: Product[] = [
  {
    id: "2",
    slug: "classic-blank-t-shirt",
    name: "Classic Blank T-Shirt",
    price: 490,
    category: "T-Shirts",
    images: [],
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: 42,
    description: "A clean, undecorated T-shirt blank, ready for your label, print, or embroidery.",
    createdAt: 6,
    sold: 640,
  },
  {
    id: "3",
    slug: "essential-blank-vest",
    name: "Essential Blank Vest",
    price: 550,
    category: "Vests",
    images: [],
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: 9,
    description: "An undecorated vest blank, ready to customize with your own branding.",
    createdAt: 3,
    sold: 180,
  },
  {
    id: "5",
    slug: "pullover-blank-hoodie",
    name: "Pullover Blank Hoodie",
    price: 790,
    category: "Hoodies",
    images: [],
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: 21,
    description: "A plain pullover hoodie blank, ready for print, embroidery, or resale.",
    createdAt: 5,
    sold: 140,
  },
  {
    id: "1",
    slug: "everyday-blank-jacket",
    name: "Everyday Blank Jacket",
    price: 1290,
    category: "Jackets",
    images: [],
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: 14,
    description: "An undecorated jacket blank, ready to carry your label or custom finish.",
    createdAt: 4,
    sold: 210,
  },
  {
    id: "6",
    slug: "relaxed-blank-trousers",
    name: "Relaxed Blank Trousers",
    price: 520,
    category: "Trousers",
    images: [],
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: 33,
    description: "A simple trouser blank, ready for your brand's own print or finishing.",
    createdAt: 2,
    sold: 95,
  },
  {
    id: "4",
    slug: "rib-knit-beanie",
    name: "Rib Knit Beanie",
    price: 390,
    category: "Beanies",
    images: [],
    sizes: ["One Size"],
    stock: 4,
    description: "An undecorated beanie blank, ready for your own branding.",
    createdAt: 1,
    sold: 320,
  },
];

// Read live products updated from the Admin Dashboard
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
    // fallback to static list
  }
  return products;
}

export const findProduct = (slug: string) => {
  const live = getLiveProducts();
  return live.find((p) => p.slug === slug || p.id === slug) ?? products.find((p) => p.slug === slug);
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


