import "server-only";
import { connection } from "next/server";
import type { Product } from "@/features/catalog/types";
import { mockProducts } from "@/features/catalog/data/mock-products";
import { toKobo } from "@/shared/types/money";
import { getDatabase } from "@/server/db";

export interface CatalogService {
  listProducts(): Promise<readonly Product[]>;
  getProductBySlug(slug: string): Promise<Product | null>;
}

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  sku: string;
  drop_number: number;
  drop_name: string;
  category: string;
  price_kobo: string;
  description: string;
  fit: string;
  material: string;
  image_urls: string[];
  stock_by_size: Product["stockBySize"];
  show_in_home_orbit: boolean;
  show_in_home_arrivals: boolean;
}

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    sku: row.sku,
    dropNumber: row.drop_number,
    dropName: row.drop_name,
    category: row.category,
    priceKobo: toKobo(Number(row.price_kobo)),
    description: row.description,
    fit: row.fit,
    material: row.material,
    imageUrls: row.image_urls,
    stockBySize: row.stock_by_size,
    showInHomeOrbit: row.show_in_home_orbit,
    showInHomeArrivals: row.show_in_home_arrivals,
  };
}

async function listDatabaseProducts() {
  const sql = getDatabase();
  const rows = await sql<ProductRow[]>`
    SELECT id, slug, name, sku, drop_number, drop_name, category, price_kobo,
      description, fit, material, image_urls, stock_by_size, show_in_home_orbit,
      show_in_home_arrivals
    FROM catalog_products
    WHERE active = TRUE
    ORDER BY drop_number DESC, name ASC
  `;
  return rows.map(mapProduct);
}

async function listProducts() {
  const source = process.env.CATALOG_SOURCE ?? "mock";
  if (source === "mock") return mockProducts;
  if (source === "postgres") return listDatabaseProducts();
  throw new Error("CATALOG_SOURCE must be either 'mock' or 'postgres'.");
}

export async function prepareCatalogRequest() {
  if (process.env.CATALOG_SOURCE === "postgres") {
    await connection();
  }
}

export const catalogService: CatalogService = {
  listProducts,
  async getProductBySlug(slug) {
    const products = await listProducts();
    return products.find((product) => product.slug === slug) ?? null;
  },
};
