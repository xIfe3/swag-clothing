import { NextRequest, NextResponse } from "next/server";
import type { GarmentSize, Product } from "@/features/catalog/types";
import { accountCookieName } from "@/server/auth";
import { getAdminEmailFromToken } from "@/server/admin-auth";
import { parseAdminCatalogProduct } from "@/server/catalog-input";
import { getDatabase } from "@/server/db";
import { isRecord, jsonError } from "@/server/http";
import { toKobo } from "@/shared/types/money";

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
  stock_by_size: Partial<Record<GarmentSize, number>>;
  show_in_home_orbit: boolean;
  show_in_home_arrivals: boolean;
  active: boolean;
  updated_at: Date;
}

function mapProduct(row: ProductRow): Product & { active: boolean; updatedAt: string } {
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
    active: row.active,
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(accountCookieName)?.value;
  try {
    const adminEmail = await getAdminEmailFromToken(token);
    if (!adminEmail) return jsonError("Admin access is required.", 401);
    const sql = getDatabase();
    const rows = await sql<ProductRow[]>`
      SELECT id, slug, name, sku, drop_number, drop_name, category, price_kobo,
        description, fit, material, image_urls, stock_by_size, show_in_home_orbit,
        show_in_home_arrivals, active, updated_at
      FROM catalog_products
      ORDER BY drop_number DESC, name ASC
    `;
    return NextResponse.json({ products: rows.map(mapProduct) });
  } catch (issue) {
    console.error("Admin product list failed", issue);
    return jsonError("Products could not be loaded.", 503);
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(accountCookieName)?.value;
  try {
    const adminEmail = await getAdminEmailFromToken(token);
    if (!adminEmail) return jsonError("Admin access is required.", 401);

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Request body must be valid JSON.", 400);
    }
    if (!isRecord(payload)) return jsonError("Product details are invalid.", 400);

    const product = parseAdminCatalogProduct(payload);
    if (!product) {
      return jsonError(
        "Check the product fields, stock values, and uploaded image URLs.",
        400,
      );
    }

    const sql = getDatabase();
    const rows = await sql<ProductRow[]>`
      INSERT INTO catalog_products (
        id, slug, name, sku, drop_number, drop_name, category, price_kobo,
        description, fit, material, image_urls, stock_by_size, show_in_home_orbit,
        show_in_home_arrivals, active
      )
      VALUES (
        ${product.id}, ${product.slug}, ${product.name}, ${product.sku},
        ${product.dropNumber}, ${product.dropName}, ${product.category},
        ${product.priceKobo}, ${product.description}, ${product.fit},
        ${product.material}, ${sql.json(product.imageUrls)},
        ${sql.json(product.stockBySize)}, ${product.showInHomeOrbit},
        ${product.showInHomeArrivals}, ${product.active}
      )
      ON CONFLICT (id) DO UPDATE SET
        slug = EXCLUDED.slug,
        name = EXCLUDED.name,
        sku = EXCLUDED.sku,
        drop_number = EXCLUDED.drop_number,
        drop_name = EXCLUDED.drop_name,
        category = EXCLUDED.category,
        price_kobo = EXCLUDED.price_kobo,
        description = EXCLUDED.description,
        fit = EXCLUDED.fit,
        material = EXCLUDED.material,
        image_urls = EXCLUDED.image_urls,
        stock_by_size = EXCLUDED.stock_by_size,
        show_in_home_orbit = EXCLUDED.show_in_home_orbit,
        show_in_home_arrivals = EXCLUDED.show_in_home_arrivals,
        active = EXCLUDED.active,
        updated_at = NOW()
      RETURNING id, slug, name, sku, drop_number, drop_name, category,
        price_kobo, description, fit, material, image_urls, stock_by_size,
        show_in_home_orbit, show_in_home_arrivals, active, updated_at
    `;
    return NextResponse.json(
      { product: rows[0] ? mapProduct(rows[0]) : product },
      { status: 201 },
    );
  } catch (issue) {
    console.error("Admin product save failed", issue);
    return jsonError("Product could not be saved.", 503);
  }
}
