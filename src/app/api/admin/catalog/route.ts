import { NextRequest, NextResponse } from "next/server";
import { hasAdminBearerToken } from "@/server/admin-auth";
import {
  parseAdminCatalogProduct,
  type AdminCatalogProduct,
} from "@/server/catalog-input";
import { getDatabase } from "@/server/db";
import { isRecord, jsonError } from "@/server/http";

export async function POST(request: NextRequest) {
  if (!hasAdminBearerToken(request, "CATALOG_ADMIN_SECRET")) {
    return jsonError("Catalog update is not authorized.", 401);
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  if (
    !isRecord(payload) ||
    !Array.isArray(payload.products) ||
    payload.products.length === 0 ||
    payload.products.length > 200
  ) {
    return jsonError(
      "Provide 1 to 200 valid products with approved images.",
      400,
    );
  }
  const products: AdminCatalogProduct[] = [];
  for (const product of payload.products) {
    const parsedProduct = parseAdminCatalogProduct(product);
    if (!parsedProduct) {
      return jsonError(
        "Provide 1 to 200 valid products with approved images.",
        400,
      );
    }
    products.push(parsedProduct);
  }

  try {
    const sql = getDatabase();
    await sql.begin(async (transaction) => {
      for (const product of products) {
        await transaction`
          INSERT INTO catalog_products (
            id, slug, name, sku, drop_number, drop_name, category, price_kobo,
            description, fit, material, image_urls, stock_by_size,
            show_in_home_orbit, show_in_home_arrivals, active
          )
          VALUES (
            ${product.id}, ${product.slug}, ${product.name}, ${product.sku},
            ${product.dropNumber}, ${product.dropName}, ${product.category},
            ${product.priceKobo}, ${product.description}, ${product.fit},
            ${product.material}, ${transaction.json(product.imageUrls)},
            ${transaction.json(product.stockBySize)}, ${product.showInHomeOrbit},
            ${product.showInHomeArrivals}, TRUE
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
            active = TRUE,
            updated_at = NOW()
        `;
      }
    });
    return NextResponse.json({ updated: products.length });
  } catch (issue) {
    console.error("Catalog update failed", issue);
    return jsonError(
      issue instanceof Error && issue.message.includes("not configured")
        ? issue.message
        : "Catalog data could not be saved.",
      issue instanceof Error && issue.message.includes("not configured") ? 503 : 500,
    );
  }
}
