import { NextRequest, NextResponse } from "next/server";
import { findOrderByNumber } from "@/server/order-repository";
import { verifyOrderAccessToken } from "@/server/order-access";
import { getSessionEmail } from "@/server/auth";
import { jsonError } from "@/server/http";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> },
) {
  const { orderNumber } = await context.params;
  const accountEmail = await getSessionEmail(request);
  const hasOrderAccess = verifyOrderAccessToken(
    request.cookies.get("swag-order-access")?.value,
    orderNumber,
  );

  try {
    const order = await findOrderByNumber(orderNumber);
    if (
      !order ||
      order.status === "pending_payment" ||
      order.status === "payment_failed"
    ) {
      return jsonError("Paid order not found.", 404);
    }
    if (!hasOrderAccess && accountEmail?.toLowerCase() !== order.email.toLowerCase()) {
      return jsonError("Order details are not available for this account.", 401);
    }
    return NextResponse.json({ order });
  } catch (issue) {
    console.error("Order confirmation lookup failed", { orderNumber, issue });
    return jsonError("Order details are temporarily unavailable.", 503);
  }
}
