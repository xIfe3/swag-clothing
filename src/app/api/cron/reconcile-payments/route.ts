import { NextRequest, NextResponse } from "next/server";
import { hasAdminBearerToken } from "@/server/admin-auth";
import {
  findOrderByReference,
  listPendingPaymentsForReconciliation,
  markOrderPaid,
  markOrderPaymentFailed,
} from "@/server/order-repository";
import { sendOrderNotifications } from "@/server/order-notifications";
import { verifyPaystackTransaction } from "@/server/paystack";
import { jsonError } from "@/server/http";

export async function POST(request: NextRequest) {
  if (!hasAdminBearerToken(request, "CRON_SECRET")) {
    return jsonError("Payment reconciliation is not authorized.", 401);
  }

  try {
    const pending = await listPendingPaymentsForReconciliation();
    let paid = 0;
    let released = 0;
    let stillPending = 0;
    let failed = 0;

    for (const item of pending) {
      try {
        const verified = await verifyPaystackTransaction(item.payment_reference);
        const order = await findOrderByReference(item.payment_reference);
        if (!order) throw new Error("Order reference was not found.");
        if (
          verified.reference !== item.payment_reference ||
          verified.orderNumber !== order.orderNumber ||
          verified.amountKobo !== order.totalKobo ||
          verified.currency !== "NGN"
        ) {
          throw new Error("Paystack verification does not match the stored order.");
        }

        if (verified.status === "success") {
          const result = await markOrderPaid(item.payment_reference);
          if (result.newlyPaid) {
            await sendOrderNotifications(result.order);
          }
          paid += 1;
        } else if (
          verified.status === "abandoned" ||
          verified.status === "failed"
        ) {
          await markOrderPaymentFailed(item.payment_reference);
          released += 1;
        } else {
          stillPending += 1;
        }
      } catch (issue) {
        failed += 1;
        console.error("Payment reconciliation failed", {
          orderNumber: item.order_number,
          issue,
        });
      }
    }
    return NextResponse.json({ checked: pending.length, paid, released, stillPending, failed });
  } catch (issue) {
    console.error("Payment reconciliation batch failed", issue);
    return jsonError("Payment reconciliation could not run.", 503);
  }
}
