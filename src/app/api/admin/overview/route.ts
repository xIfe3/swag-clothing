import { NextRequest, NextResponse } from "next/server";
import { accountCookieName } from "@/server/auth";
import { getAdminEmailFromToken } from "@/server/admin-auth";
import { getDatabase } from "@/server/db";
import { listOrdersForAdmin } from "@/server/order-repository";
import { jsonError } from "@/server/http";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(accountCookieName)?.value;
  try {
    const adminEmail = await getAdminEmailFromToken(token);
    if (!adminEmail) return jsonError("Admin access is required.", 401);
    const sql = getDatabase();
    const [summary, inventory, recentOrders] = await Promise.all([
      sql<{
        paid_orders: string;
        pending_orders: string;
        revenue_kobo: string;
        customers: string;
        active_products: string;
      }[]>`
        SELECT
          COUNT(*) FILTER (WHERE paid_at IS NOT NULL)::TEXT AS paid_orders,
          COUNT(*) FILTER (WHERE status = 'pending_payment')::TEXT AS pending_orders,
          COALESCE(SUM(total_kobo) FILTER (WHERE paid_at IS NOT NULL), 0)::TEXT AS revenue_kobo,
          (SELECT COUNT(*) FROM customers)::TEXT AS customers,
          (SELECT COUNT(*) FROM catalog_products WHERE active = TRUE)::TEXT AS active_products
        FROM orders
      `,
      sql<{ low_stock_products: string; sold_out_products: string }[]>`
        SELECT
          COUNT(*) FILTER (
            WHERE EXISTS (
              SELECT 1 FROM jsonb_each_text(stock_by_size) AS size_stock(size, count)
              WHERE size_stock.count::INTEGER > 0 AND size_stock.count::INTEGER <= 2
            )
          )::TEXT AS low_stock_products,
          COUNT(*) FILTER (
            WHERE NOT EXISTS (
              SELECT 1 FROM jsonb_each_text(stock_by_size) AS size_stock(size, count)
              WHERE size_stock.count::INTEGER > 0
            )
          )::TEXT AS sold_out_products
        FROM catalog_products
        WHERE active = TRUE
      `,
      listOrdersForAdmin(null, ""),
    ]);

    return NextResponse.json({
      summary: {
        paidOrders: Number(summary[0]?.paid_orders ?? 0),
        pendingOrders: Number(summary[0]?.pending_orders ?? 0),
        revenueKobo: Number(summary[0]?.revenue_kobo ?? 0),
        customers: Number(summary[0]?.customers ?? 0),
        activeProducts: Number(summary[0]?.active_products ?? 0),
        lowStockProducts: Number(inventory[0]?.low_stock_products ?? 0),
        soldOutProducts: Number(inventory[0]?.sold_out_products ?? 0),
      },
      recentOrders: recentOrders.slice(0, 8).map((order) => ({
        orderNumber: order.orderNumber,
        email: order.email,
        fullName: order.contact.fullName,
        totalKobo: order.totalKobo,
        status: order.status,
        createdAt: order.createdAt,
      })),
    });
  } catch (issue) {
    console.error("Admin overview failed", issue);
    return jsonError("Dashboard summary could not be loaded.", 503);
  }
}
