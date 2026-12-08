import { NextRequest, NextResponse } from "next/server";
import { accountCookieName } from "@/server/auth";
import { getAdminEmailFromToken } from "@/server/admin-auth";
import { getDatabase } from "@/server/db";
import { jsonError } from "@/server/http";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(accountCookieName)?.value;
  try {
    const adminEmail = await getAdminEmailFromToken(token);
    if (!adminEmail) return jsonError("Admin access is required.", 401);

    const search = request.nextUrl.searchParams.get("search")?.trim() ?? "";
    if (search.length > 120) {
      return jsonError("Customer search is too long.", 400);
    }
    const pattern = `%${search}%`;
    const sql = getDatabase();
    const customers = await sql<{
      email: string;
      full_name: string | null;
      phone: string | null;
      created_at: Date;
      order_count: string;
      spent_kobo: string;
      last_order_at: Date | null;
    }[]>`
      SELECT
        c.email,
        c.full_name,
        c.phone,
        c.created_at,
        COUNT(o.order_number) FILTER (
          WHERE o.status NOT IN ('pending_payment', 'payment_failed')
        )::TEXT AS order_count,
        COALESCE(SUM(o.total_kobo) FILTER (WHERE o.paid_at IS NOT NULL), 0)::TEXT AS spent_kobo,
        MAX(o.created_at) FILTER (
          WHERE o.status NOT IN ('pending_payment', 'payment_failed')
        ) AS last_order_at
      FROM customers c
      LEFT JOIN orders o ON LOWER(o.email) = LOWER(c.email)
      WHERE (
        ${search} = ''
        OR c.email ILIKE ${pattern}
        OR COALESCE(c.full_name, '') ILIKE ${pattern}
        OR COALESCE(c.phone, '') ILIKE ${pattern}
      )
      GROUP BY c.email
      ORDER BY last_order_at DESC NULLS LAST, c.created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({
      customers: customers.map((customer) => ({
        email: customer.email,
        fullName: customer.full_name ?? "",
        phone: customer.phone ?? "",
        createdAt: customer.created_at.toISOString(),
        orders: Number(customer.order_count),
        spentKobo: Number(customer.spent_kobo),
        lastOrderAt: customer.last_order_at?.toISOString() ?? null,
      })),
    });
  } catch (issue) {
    console.error("Admin customer list failed", issue);
    return jsonError("Customers could not be loaded.", 503);
  }
}
