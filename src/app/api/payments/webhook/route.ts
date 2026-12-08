import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { findOrderByReference, markOrderPaid } from "@/server/order-repository";
import {
  sendOrderNotifications,
  sendRefundNotification,
} from "@/server/order-notifications";
import { getPaystackWebhookSecret, verifyPaystackTransaction } from "@/server/paystack";
import { isRecord } from "@/server/http";
import { updateRefundFromWebhook } from "@/server/refund-repository";

function isValidSignature(body: string, signature: string, secret: string) {
  const expected = createHmac("sha512", secret).update(body).digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") ?? "";
  let secret: string;
  try {
    secret = getPaystackWebhookSecret();
  } catch (issue) {
    console.error("Paystack webhook is not configured", issue);
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }

  if (!isValidSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }
  if (!isRecord(payload) || typeof payload.event !== "string" || !isRecord(payload.data)) {
    return NextResponse.json({ received: true });
  }
  if (
    payload.event === "refund.pending" ||
    payload.event === "refund.processed" ||
    payload.event === "refund.failed"
  ) {
    const data = payload.data;
    const transaction = data.transaction;
    const paymentReference =
      typeof data.transaction_reference === "string"
        ? data.transaction_reference
        : typeof transaction === "string"
          ? transaction
          : isRecord(transaction) && typeof transaction.reference === "string"
            ? transaction.reference
            : null;
    if (!paymentReference || paymentReference.length > 200) {
      return NextResponse.json({ error: "Missing refund transaction reference." }, { status: 400 });
    }
    const refundStatus =
      payload.event === "refund.processed"
        ? "processed"
        : payload.event === "refund.failed"
          ? "failed"
          : "pending";
    const refundId =
      typeof data.id === "string" || typeof data.id === "number"
        ? String(data.id)
        : null;
    try {
      const refund = await updateRefundFromWebhook({
        paymentReference,
        status: refundStatus,
        providerRefundId: refundId,
        providerMessage: typeof data.message === "string" ? data.message.slice(0, 500) : null,
      });
      if (refund?.status === "processed") {
        try {
          const order = await findOrderByReference(paymentReference);
          if (order) await sendRefundNotification(order, refund);
        } catch (issue) {
          console.error("Refund confirmation email failed", {
            paymentReference,
            issue,
          });
        }
      }
      return NextResponse.json({ received: true });
    } catch (issue) {
      console.error("Paystack refund webhook processing failed", {
        paymentReference,
        issue,
      });
      return NextResponse.json({ error: "Refund webhook processing failed." }, { status: 500 });
    }
  }
  if (payload.event !== "charge.success") {
    return NextResponse.json({ received: true });
  }
  const reference = payload.data.reference;
  if (typeof reference !== "string" || reference.length > 200) {
    return NextResponse.json({ error: "Missing transaction reference." }, { status: 400 });
  }

  try {
    const verified = await verifyPaystackTransaction(reference);
    const order = await findOrderByReference(reference);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (
      verified.status !== "success" ||
      verified.reference !== reference ||
      verified.orderNumber !== order.orderNumber ||
      verified.amountKobo !== order.totalKobo ||
      verified.currency !== "NGN"
    ) {
      return NextResponse.json({ error: "Transaction verification failed." }, { status: 400 });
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
    return NextResponse.json({ received: true });
  } catch (issue) {
    console.error("Paystack webhook processing failed", { reference, issue });
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
