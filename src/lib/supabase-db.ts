import { createClient } from "@supabase/supabase-js";
import type { Product, ColorVariant } from "@/data/products";

export const EXTERNAL_SUPABASE_URL = "https://jyckkuekycrchqgmfjdb.supabase.co";
export const EXTERNAL_SUPABASE_KEY = "sb_publishable_QqAZvSKCg0h8STaE9oOKQQ_irCG_j9T";

export const supabaseDb = createClient(EXTERNAL_SUPABASE_URL, EXTERNAL_SUPABASE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

export type BlankGarment = Product & {
  gsm?: string;
  fabric?: string;
  fit?: string;
  bulkPrice?: number;
  tearAwayTag?: boolean;
  printMethods?: string;
  leadTime?: string;
};

// Map DB row to Frontend garment
export function dbRowToGarment(row: any): BlankGarment {
  return {
    id: String(row.id),
    slug: row.slug || String(row.id),
    name: row.name || "Untitled Garment",
    price: Number(row.price) || 0,
    bulkPrice: row.bulk_price ? Number(row.bulk_price) : undefined,
    category: row.category || "T-Shirts",
    productType: (row.product_type === "original" ? "original" : "blank") as "blank" | "original",
    description: row.description || "",
    fabric: row.fabric || undefined,
    gsm: row.gsm || undefined,
    fit: row.fit || undefined,
    tearAwayTag: Boolean(row.tear_away_tag),
    printMethods: row.print_methods || undefined,
    leadTime: row.lead_time || undefined,
    onSale: Boolean(row.on_sale),
    salePrice: row.sale_price ? Number(row.sale_price) : undefined,
    sizes: Array.isArray(row.sizes) && row.sizes.length > 0 ? row.sizes : ["S", "M", "L", "XL", "2XL"],
    stock: typeof row.stock === "number" ? row.stock : 50,
    colorVariants: Array.isArray(row.color_variants) ? (row.color_variants as ColorVariant[]) : [],
    images: Array.isArray(row.images) ? row.images : [],
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    sold: typeof row.sold === "number" ? row.sold : 0,
    badge: (row.stock !== undefined && row.stock < 10) ? "Low Stock" : undefined,
  };
}

// Map Frontend garment to DB row
export function garmentToDbRow(p: Partial<BlankGarment> & { id: string; name: string; price: number }) {
  return {
    id: String(p.id),
    slug: p.slug || String(p.id),
    name: p.name,
    price: Number(p.price) || 0,
    bulk_price: p.bulkPrice ? Number(p.bulkPrice) : null,
    category: p.category || "T-Shirts",
    product_type: p.productType || "blank",
    description: p.description || "",
    fabric: p.fabric || "",
    gsm: p.gsm || "",
    fit: p.fit || "",
    tear_away_tag: Boolean(p.tearAwayTag),
    print_methods: p.printMethods || "",
    lead_time: p.leadTime || "",
    on_sale: Boolean(p.onSale),
    sale_price: p.salePrice ? Number(p.salePrice) : null,
    sizes: Array.isArray(p.sizes) ? p.sizes : ["S", "M", "L", "XL", "2XL"],
    stock: typeof p.stock === "number" ? p.stock : 50,
    color_variants: Array.isArray(p.colorVariants) ? p.colorVariants : [],
    images: Array.isArray(p.images) ? p.images : [],
    updated_at: new Date().toISOString(),
  };
}

// Fetch products from cloud database
export async function fetchCloudProducts(): Promise<BlankGarment[]> {
  try {
    const { data, error } = await supabaseDb
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("[Cloud DB] Error fetching products:", error.message);
      return [];
    }
    if (Array.isArray(data) && data.length > 0) {
      return data.map(dbRowToGarment);
    }
  } catch (err) {
    console.warn("[Cloud DB] Network error fetching products:", err);
  }
  return [];
}

// Save or update a product in the cloud database
export async function saveCloudProduct(garment: BlankGarment): Promise<boolean> {
  try {
    const row = garmentToDbRow(garment);
    const { error } = await supabaseDb.from("products").upsert(row, { onConflict: "id" });
    if (error) {
      console.error("[Cloud DB] Error saving product:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Cloud DB] Network error saving product:", err);
    return false;
  }
}

// Delete a product from the cloud database
export async function deleteCloudProduct(id: string): Promise<boolean> {
  try {
    const { error } = await supabaseDb.from("products").delete().eq("id", String(id));
    if (error) {
      console.error("[Cloud DB] Error deleting product:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Cloud DB] Network error deleting product:", err);
    return false;
  }
}

// Fetch categories from cloud database
export async function fetchCloudCategories(): Promise<string[]> {
  try {
    const { data, error } = await supabaseDb.from("categories").select("name");
    if (error) {
      console.warn("[Cloud DB] Error fetching categories:", error.message);
      return [];
    }
    if (Array.isArray(data) && data.length > 0) {
      return data.map((c) => c.name).filter(Boolean);
    }
  } catch (err) {
    console.warn("[Cloud DB] Network error fetching categories:", err);
  }
  return [];
}

// Add a category to the cloud database
export async function addCloudCategory(name: string): Promise<boolean> {
  const trimmed = name.trim();
  if (!trimmed) return false;
  try {
    const { error } = await supabaseDb
      .from("categories")
      .upsert({ name: trimmed }, { onConflict: "name" });
    if (error) {
      console.error("[Cloud DB] Error adding category:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Cloud DB] Network error adding category:", err);
    return false;
  }
}
