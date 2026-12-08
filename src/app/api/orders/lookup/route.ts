import { NextRequest, NextResponse } from "next/server";
import { findOrderByNumberAndEmail } from "@/server/order-repository";
import { isValidEmail, jsonError } from "@/server/http";

export async function GET(request: NextRequest) {
  const orderNumber = request.nextUrl.searchParams.get("orderNumber")?.trim();
  const email = request.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  if (
    !orderNumber ||
    orderNumber.length > 80 ||
    !email ||
    !isValidEmail(email)
  ) {
    return jsonError("Enter a valid order number and checkout email.", 400);
  }

  try {
    const order = await findOrderByNumberAndEmail(orderNumber, email);
    if (!order || order.status === "pending_payment" || order.status === "payment_failed") {
      return jsonError("No matching paid order was found.", 404);
    }
    return NextResponse.json({
      order: {
        orderNumber: order.orderNumber,
        email: order.email,
        lines: order.lines,
        subtotalKobo: order.subtotalKobo,
        deliveryFeeKobo: order.deliveryFeeKobo,
        totalKobo: order.totalKobo,
        status: order.status,
        createdAt: order.createdAt,
      },
    });
  } catch (issue) {
    console.error("Guest order lookup failed", issue);
    return jsonError("Order tracking is temporarily unavailable.", 503);
  }
}
