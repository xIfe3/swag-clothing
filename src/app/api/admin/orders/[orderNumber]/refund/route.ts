import { NextRequest, NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/server/admin-auth";
import { isRecord, jsonError, readString } from "@/server/http";
import { assertPaystackConfigured, initiatePaystackRefund } from "@/server/paystack";
import {
  beginFullRefund,
  RefundRequestError,
  updateRefundRequest,
} from "@/server/refund-repository";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> },
) {
  const adminEmail = await getAdminEmailFromRequest(request);
  if (!adminEmail) return jsonError("Admin access is required.", 401);
  const { orderNumber } = await context.params;
  if (!orderNumber || orderNumber.length > 80) {
    return jsonError("Order number is invalid.", 400);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Refund details are invalid.", 400);
  }
  const reason = isRecord(payload) ? readString(payload.reason, 100) : null;
  if (!reason) return jsonError("Enter a reason for the full refund.", 400);

  try {
    assertPaystackConfigured();
    const requestInfo = await beginFullRefund({
      orderNumber,
      requestedBy: adminEmail,
      reason,
    });
    if (!requestInfo.refund) {
      return jsonError("Refund request could not be recorded.", 503);
    }

    try {
      const providerRefund = await initiatePaystackRefund({
        reference: requestInfo.paymentReference,
        amountKobo: requestInfo.refund.amountKobo,
        reason,
      });
      const refund = await updateRefundRequest(requestInfo.refund.id, {
        status: providerRefund.status,
        providerRefundId: providerRefund.id,
        providerMessage: providerRefund.message,
      });
      return NextResponse.json({ refund }, { status: 202 });
    } catch (issue) {
      const message =
        issue instanceof Error
          ? issue.message.slice(0, 500)
          : "Paystack did not confirm the refund request.";
      await updateRefundRequest(requestInfo.refund.id, {
        status: "needs_review",
        providerMessage: message,
      });
      console.error("Paystack refund outcome requires review", {
        orderNumber,
        issue,
      });
      return jsonError(
        "Refund submission could not be confirmed. Check Paystack before attempting another refund.",
        503,
      );
    }
  } catch (issue) {
    if (issue instanceof RefundRequestError) {
      return jsonError(issue.message, issue.status);
    }
    console.error("Order refund request failed", { orderNumber, issue });
    return jsonError("Refund could not be requested.", 503);
  }
}
