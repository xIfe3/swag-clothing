import "server-only";
import { isRecord } from "@/server/http";

interface PaystackApiResponse {
  status?: boolean;
  message?: string;
  data?: unknown;
}

export interface PaystackTransaction {
  reference: string;
  authorizationUrl: string;
}

export interface PaystackRefund {
  id: string | null;
  status: "pending" | "processed" | "failed";
  message: string | null;
}

function getSecretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  return key;
}

export function assertPaystackConfigured() {
  getSecretKey();
}

async function paystackRequest(
  path: string,
  init: RequestInit,
): Promise<unknown> {
  const response = await fetch(`https://api.paystack.co${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  const result = (await response.json().catch(() => null)) as
    | PaystackApiResponse
    | null;
  if (!response.ok || !result?.status) {
    throw new Error(
      result?.message ?? `Paystack request failed (${response.status}).`,
    );
  }
  return result.data;
}

export async function initializePaystackTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  orderNumber: string;
  callbackUrl: string;
}): Promise<PaystackTransaction> {
  const data = await paystackRequest("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: {
        order_number: input.orderNumber,
        custom_fields: [
          {
            display_name: "Order number",
            variable_name: "order_number",
            value: input.orderNumber,
          },
        ],
      },
    }),
  });
  if (
    !isRecord(data) ||
    typeof data.authorization_url !== "string" ||
    typeof data.reference !== "string" ||
    data.reference !== input.reference
  ) {
    throw new Error("Paystack returned an invalid transaction response.");
  }
  return {
    authorizationUrl: data.authorization_url,
    reference: data.reference,
  };
}

export async function verifyPaystackTransaction(reference: string) {
  const data = await paystackRequest(
    `/transaction/verify/${encodeURIComponent(reference)}`,
    { method: "GET" },
  );
  if (!isRecord(data) || !isRecord(data.metadata)) {
    throw new Error("Paystack returned an invalid verification response.");
  }

  const metadataOrderNumber = data.metadata.order_number;
  if (
    typeof data.reference !== "string" ||
    typeof data.status !== "string" ||
    typeof data.amount !== "number" ||
    typeof data.currency !== "string" ||
    typeof metadataOrderNumber !== "string"
  ) {
    throw new Error("Paystack verification data is incomplete.");
  }

  return {
    reference: data.reference,
    status: data.status,
    amountKobo: data.amount,
    currency: data.currency,
    orderNumber: metadataOrderNumber,
  };
}

export async function initiatePaystackRefund(input: {
  reference: string;
  amountKobo: number;
  reason: string;
}) {
  const data = await paystackRequest("/refund", {
    method: "POST",
    body: JSON.stringify({
      transaction: input.reference,
      amount: input.amountKobo,
      currency: "NGN",
      customer_note: input.reason,
      merchant_note: "SWAG full refund",
    }),
  });
  if (!isRecord(data)) {
    throw new Error("Paystack returned an invalid refund response.");
  }
  const responseStatus = data.status;
  const status =
    responseStatus === "processed"
      ? "processed"
      : responseStatus === "failed"
        ? "failed"
        : "pending";
  const refundId =
    typeof data.id === "string" || typeof data.id === "number"
      ? String(data.id)
      : null;
  return {
    id: refundId,
    status,
    message: typeof data.message === "string" ? data.message : null,
  } satisfies PaystackRefund;
}

export function getPaystackWebhookSecret() {
  const secret =
    process.env.PAYSTACK_WEBHOOK_SECRET ?? process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured for webhooks.");
  }
  return secret;
}
