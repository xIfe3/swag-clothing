import { NextRequest, NextResponse } from "next/server";
import { accountCookieName } from "@/server/auth";
import { getAdminEmailFromToken } from "@/server/admin-auth";
import { getDatabase } from "@/server/db";
import { jsonError } from "@/server/http";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const token = request.cookies.get(accountCookieName)?.value;
  const { id } = await context.params;
  if (!/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
    return jsonError("Product identifier is invalid.", 400);
  }

  try {
    const adminEmail = await getAdminEmailFromToken(token);
    if (!adminEmail) return jsonError("Admin access is required.", 401);
    const sql = getDatabase();
    const rows = await sql<{ id: string }[]>`
      UPDATE catalog_products
      SET active = FALSE, updated_at = NOW()
      WHERE id = ${id}
      RETURNING id
    `;
    if (!rows[0]) return jsonError("Product was not found.", 404);
    return NextResponse.json({ archived: true });
  } catch (issue) {
    console.error("Admin product archive failed", issue);
    return jsonError("Product could not be archived.", 503);
  }
}
