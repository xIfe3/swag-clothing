import { NextRequest, NextResponse } from "next/server";
import { createOrderAccessToken } from "@/server/order-access";
import { findOrderByReference, markOrderPaid, markOrderPaymentFailed } from "@/server/order-repository";
import { sendOrderNotifications } from "@/server/order-notifications";
import { verifyPaystackTransaction } from "@/server/paystack";

async function applyVerifiedPayment(reference: string) {
  const verified = await verifyPaystackTransaction(reference);
  const order = await findOrderByReference(reference);
  if (!order) throw new Error("The Paystack reference is not linked to an order.");

  if (
    verified.reference !== reference ||
    verified.orderNumber !== order.orderNumber ||
    verified.amountKobo !== order.totalKobo ||
    verified.currency !== "NGN"
  ) {
    throw new Error("The verified transaction does not match the order.");
  }
  if (verified.status !== "success") {
    if (verified.status === "abandoned" || verified.status === "failed") {
      await markOrderPaymentFailed(reference);
    }
    return { order: null, newlyPaid: false };
  }

  const result = await markOrderPaid(reference);
  try {
    await sendOrderNotifications(result.order);
  } catch (issue) {
    console.error("Paid order notification failed", {
      orderNumber: result.order.orderNumber,
      issue,
    });
  }
  return result;
}

export async function GET(request: NextRequest) {
  const reference =
    request.nextUrl.searchParams.get("reference") ??
    request.nextUrl.searchParams.get("trxref");
  if (!reference || reference.length > 200) {
    return NextResponse.redirect(new URL("/checkout?payment=failed", request.url));
  }

  try {
    const result = await applyVerifiedPayment(reference);
    if (!result.order) {
      return NextResponse.redirect(new URL("/checkout?payment=failed", request.url));
    }
    const response = NextResponse.redirect(
      new URL(`/order-success/${encodeURIComponent(result.order.orderNumber)}`, request.url),
    );
    response.cookies.set("swag-order-access", createOrderAccessToken(result.order.orderNumber), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/orders",
      maxAge: 30 * 60,
    });
    return response;
  } catch (issue) {
    console.error("Paystack callback verification failed", { reference, issue });
    return NextResponse.redirect(new URL("/checkout?payment=failed", request.url));
  }
}
