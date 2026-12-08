import { NextRequest, NextResponse } from "next/server";
import { accountCookieName, getSessionEmailFromToken } from "@/server/auth";
import { getDatabase } from "@/server/db";
import { isRecord, jsonError } from "@/server/http";

const maximumWishlistItems = 100;

function isProductId(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,120}$/.test(value);
}

async function getAccountEmail(request: NextRequest) {
  return getSessionEmailFromToken(
    request.cookies.get(accountCookieName)?.value,
  );
}

export async function GET(request: NextRequest) {
  try {
    const email = await getAccountEmail(request);
    if (!email) return jsonError("Sign in to sync your wishlist.", 401);
    const sql = getDatabase();
    const rows = await sql<{ product_id: string }[]>`
      SELECT product_id FROM customer_wishlist
      WHERE email = ${email}
      ORDER BY created_at DESC
      LIMIT ${maximumWishlistItems}
    `;
    return NextResponse.json({ productIds: rows.map((row) => row.product_id) });
  } catch (issue) {
    console.error("Customer wishlist could not be loaded", issue);
    return jsonError("Wishlist could not be loaded.", 503);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const email = await getAccountEmail(request);
    if (!email) return jsonError("Sign in to sync your wishlist.", 401);
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Wishlist details are invalid.", 400);
    }
    if (!isRecord(payload) || !Array.isArray(payload.productIds)) {
      return jsonError("Wishlist details are invalid.", 400);
    }
    if (
      payload.productIds.length > maximumWishlistItems ||
      !payload.productIds.every(isProductId)
    ) {
      return jsonError("Wishlist contains invalid or too many products.", 400);
    }
    const productIds = [...new Set(payload.productIds)];
    const sql = getDatabase();
    await sql.begin(async (transaction) => {
      await transaction`DELETE FROM customer_wishlist WHERE email = ${email}`;
      for (const productId of productIds) {
        await transaction`
          INSERT INTO customer_wishlist (email, product_id)
          SELECT ${email}, id FROM catalog_products WHERE id = ${productId}
          ON CONFLICT (email, product_id) DO NOTHING
        `;
      }
    });
    const saved = await sql<{ product_id: string }[]>`
      SELECT product_id FROM customer_wishlist
      WHERE email = ${email}
      ORDER BY created_at DESC
    `;
    return NextResponse.json({ productIds: saved.map((row) => row.product_id) });
  } catch (issue) {
    console.error("Customer wishlist could not be saved", issue);
    return jsonError("Wishlist could not be saved.", 503);
  }
}
