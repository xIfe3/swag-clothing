import { NextRequest, NextResponse } from "next/server";
import { accountCookieName } from "@/server/auth";
import { getAdminEmailFromToken } from "@/server/admin-auth";
import { listOrdersForAdmin } from "@/server/order-repository";
import { jsonError } from "@/server/http";

const orderStatuses = [
  "pending_payment",
  "payment_failed",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
] as const;

export async function GET(request: NextRequest) {
  const token = request.cookies.get(accountCookieName)?.value;
  try {
    const adminEmail = await getAdminEmailFromToken(token);
    if (!adminEmail) return jsonError("Admin access is required.", 401);
    const params = request.nextUrl.searchParams;
    const status = params.get("status");
    const search = params.get("search")?.trim() ?? "";
    if (
      (status && !orderStatuses.includes(status as (typeof orderStatuses)[number])) ||
      search.length > 120
    ) {
      return jsonError("Order filters are invalid.", 400);
    }
    const orders = await listOrdersForAdmin(status, search);
    return NextResponse.json({ orders });
  } catch (issue) {
    console.error("Admin order list failed", issue);
    return jsonError("Orders could not be loaded.", 503);
  }
}
