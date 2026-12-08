import "server-only";
import { randomUUID } from "node:crypto";
import { getDatabase } from "@/server/db";
import type { OrderRefund, RefundStatus } from "@/shared/types/refund";

interface RefundRow {
  id: string;
  order_number: string;
  amount_kobo: string;
  status: RefundStatus;
  reason: string;
  provider_refund_id: string | null;
  requested_by: string;
  provider_message: string | null;
  created_at: Date;
  updated_at: Date;
  processed_at: Date | null;
}

function mapRefund(row: RefundRow): OrderRefund {
  return {
    id: row.id,
    orderNumber: row.order_number,
    amountKobo: Number(row.amount_kobo),
    status: row.status,
    reason: row.reason,
    providerRefundId: row.provider_refund_id,
    requestedBy: row.requested_by,
    providerMessage: row.provider_message,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    processedAt: row.processed_at?.toISOString() ?? null,
  };
}

const refundColumns = `id, order_number, amount_kobo, status, reason,
  provider_refund_id, requested_by, provider_message, created_at,
  updated_at, processed_at`;

export class RefundRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "RefundRequestError";
  }
}

export async function beginFullRefund(input: {
  orderNumber: string;
  requestedBy: string;
  reason: string;
}) {
  const sql = getDatabase();
  return sql.begin(async (transaction) => {
    const orders = await transaction<{
      payment_reference: string;
      total_kobo: string;
      paid_at: Date | null;
    }[]>`
      SELECT payment_reference, total_kobo, paid_at
      FROM orders
      WHERE order_number = ${input.orderNumber}
      FOR UPDATE
    `;
    const order = orders[0];
    if (!order) throw new RefundRequestError("Order was not found.", 404);
    if (!order.paid_at) {
      throw new RefundRequestError("Only paid orders can be refunded.", 409);
    }

    const existing = await transaction<{ id: string }[]>`
      SELECT id FROM order_refunds
      WHERE order_number = ${input.orderNumber}
      LIMIT 1
    `;
    if (existing[0]) {
      throw new RefundRequestError(
        "A refund has already been requested for this order. Check its status before taking further action.",
        409,
      );
    }

    const id = randomUUID();
    const rows = await transaction<RefundRow[]>`
      INSERT INTO order_refunds (
        id, order_number, amount_kobo, status, reason, requested_by
      )
      VALUES (
        ${id}, ${input.orderNumber}, ${order.total_kobo}, 'requesting',
        ${input.reason}, ${input.requestedBy}
      )
      RETURNING ${transaction.unsafe(refundColumns)}
    `;
    return {
      refund: rows[0] ? mapRefund(rows[0]) : null,
      paymentReference: order.payment_reference,
    };
  });
}

export async function getOrderRefund(orderNumber: string) {
  const sql = getDatabase();
  const rows = await sql<RefundRow[]>`
    SELECT ${sql.unsafe(refundColumns)}
    FROM order_refunds
    WHERE order_number = ${orderNumber}
    LIMIT 1
  `;
  return rows[0] ? mapRefund(rows[0]) : null;
}

export async function updateRefundRequest(
  id: string,
  input: {
    status: RefundStatus;
    providerRefundId?: string | null;
    providerMessage?: string | null;
  },
) {
  const sql = getDatabase();
  const rows = await sql<RefundRow[]>`
    UPDATE order_refunds
    SET status = ${input.status},
        provider_refund_id = COALESCE(${input.providerRefundId ?? null}, provider_refund_id),
        provider_message = ${input.providerMessage ?? null},
        updated_at = NOW(),
        processed_at = CASE
          WHEN ${input.status} = 'processed' THEN COALESCE(processed_at, NOW())
          ELSE processed_at
        END
    WHERE id = ${id} AND status = 'requesting'
    RETURNING ${sql.unsafe(refundColumns)}
  `;
  if (rows[0]) return mapRefund(rows[0]);
  const current = await sql<RefundRow[]>`
    SELECT ${sql.unsafe(refundColumns)}
    FROM order_refunds WHERE id = ${id} LIMIT 1
  `;
  return current[0] ? mapRefund(current[0]) : null;
}

export async function updateRefundFromWebhook(input: {
  paymentReference: string;
  status: "pending" | "processed" | "failed";
  providerRefundId?: string | null;
  providerMessage?: string | null;
}) {
  const sql = getDatabase();
  const rows = await sql<RefundRow[]>`
    UPDATE order_refunds AS refunds
    SET status = CASE
          WHEN refunds.status = 'processed' THEN 'processed'
          ELSE ${input.status}
        END,
        provider_refund_id = COALESCE(${input.providerRefundId ?? null}, refunds.provider_refund_id),
        provider_message = ${input.providerMessage ?? null},
        updated_at = NOW(),
        processed_at = CASE
          WHEN ${input.status} = 'processed' THEN COALESCE(refunds.processed_at, NOW())
          ELSE refunds.processed_at
        END
    FROM orders
    WHERE orders.order_number = refunds.order_number
      AND orders.payment_reference = ${input.paymentReference}
    RETURNING refunds.${sql.unsafe(refundColumns.replaceAll(", ", ", refunds."))}
  `;
  return rows[0] ? mapRefund(rows[0]) : null;
}
