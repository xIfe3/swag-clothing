import "server-only";
import type {
  CartLine,
  Order,
  OrderAddress,
  OrderContact,
  OrderStatus,
} from "@/shared/types/commerce";
import { toKobo } from "@/shared/types/money";
import { getDatabase } from "@/server/db";
import type { RefundStatus } from "@/shared/types/refund";

interface OrderRow {
  order_number: string;
  email: string;
  full_name: string;
  phone: string;
  address: OrderAddress;
  lines: CartLine[];
  subtotal_kobo: string;
  delivery_fee_kobo: string;
  total_kobo: string;
  status: OrderStatus;
  created_at: Date;
  tracking_number: string | null;
  tracking_url: string | null;
  admin_note: string | null;
  refund_status?: RefundStatus | null;
}

export class InventoryReservationError extends Error {
  constructor() {
    super("A selected size is no longer available. Review your bag and try again.");
    this.name = "InventoryReservationError";
  }
}

function mapOrder(row: OrderRow): Order {
  const contact: OrderContact = {
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
  };
  return {
    orderNumber: row.order_number,
    email: row.email,
    contact,
    address: row.address,
    lines: row.lines,
    subtotalKobo: toKobo(Number(row.subtotal_kobo)),
    deliveryFeeKobo: toKobo(Number(row.delivery_fee_kobo)),
    totalKobo: toKobo(Number(row.total_kobo)),
    status: row.status,
    createdAt: row.created_at.toISOString(),
    trackingNumber: row.tracking_number,
    trackingUrl: row.tracking_url,
    refundStatus: row.refund_status ?? null,
  };
}

const orderColumns = `order_number, email, full_name, phone, address, lines,
  subtotal_kobo, delivery_fee_kobo, total_kobo, status, created_at,
  tracking_number, tracking_url, admin_note`;
const accountOrderColumns = `orders.order_number, orders.email, orders.full_name,
  orders.phone, orders.address, orders.lines, orders.subtotal_kobo,
  orders.delivery_fee_kobo, orders.total_kobo, orders.status,
  orders.created_at, orders.tracking_number, orders.tracking_url,
  orders.admin_note`;

export async function createPendingOrder(input: {
  orderNumber: string;
  paymentReference: string;
  contact: OrderContact;
  address: OrderAddress;
  lines: readonly CartLine[];
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  policiesAccepted: boolean;
}) {
  if (!input.policiesAccepted) {
    throw new Error("Store policy acceptance is required before checkout.");
  }
  const sql = getDatabase();
  return sql.begin(async (transaction) => {
    for (const line of input.lines) {
      const reserved = await transaction<{ id: string }[]>`
        UPDATE catalog_products
        SET stock_by_size = jsonb_set(
          stock_by_size,
          ARRAY[${line.size}],
          to_jsonb((stock_by_size ->> ${line.size})::INTEGER - ${line.quantity}),
          TRUE
        ),
        updated_at = NOW()
        WHERE id = ${line.productId}
          AND active = TRUE
          AND COALESCE((stock_by_size ->> ${line.size})::INTEGER, 0) >= ${line.quantity}
        RETURNING id
      `;
      if (!reserved[0]) throw new InventoryReservationError();
    }

    await transaction`
      INSERT INTO customers (email, full_name, phone)
      VALUES (
        ${input.contact.email.toLowerCase()},
        ${input.contact.fullName},
        ${input.contact.phone}
      )
      ON CONFLICT (email) DO UPDATE
      SET full_name = EXCLUDED.full_name,
          phone = EXCLUDED.phone
    `;

    const rows = await transaction<OrderRow[]>`
      INSERT INTO orders (
        order_number, payment_reference, email, full_name, phone, address,
        lines, subtotal_kobo, delivery_fee_kobo, total_kobo, status,
        policy_accepted_at
      )
      VALUES (
        ${input.orderNumber}, ${input.paymentReference},
        ${input.contact.email.toLowerCase()}, ${input.contact.fullName},
        ${input.contact.phone}, ${transaction.json(input.address)},
        ${transaction.json(input.lines)}, ${input.subtotalKobo}, ${input.deliveryFeeKobo},
        ${input.totalKobo}, 'pending_payment', NOW()
      )
      RETURNING ${transaction.unsafe(orderColumns)}
    `;
    if (!rows[0]) throw new Error("The pending order could not be created.");
    await transaction`
      INSERT INTO order_status_events (
        order_number, from_status, to_status, note, changed_by
      )
      VALUES (
        ${input.orderNumber}, NULL, 'pending_payment',
        'Order created at checkout.', 'system'
      )
    `;
    return mapOrder(rows[0]);
  });
}

export async function findOrderByReference(reference: string) {
  const sql = getDatabase();
  const rows = await sql<OrderRow[]>`
    SELECT ${sql.unsafe(orderColumns)}
    FROM orders
    WHERE payment_reference = ${reference}
    LIMIT 1
  `;
  return rows[0] ? mapOrder(rows[0]) : null;
}

export async function listPendingPaymentsForReconciliation() {
  const sql = getDatabase();
  return sql<{ payment_reference: string; order_number: string }[]>`
    SELECT payment_reference, order_number
    FROM orders
    WHERE status = 'pending_payment'
      AND created_at < NOW() - INTERVAL '15 minutes'
    ORDER BY created_at ASC
    LIMIT 50
  `;
}

export async function findOrderByNumber(orderNumber: string) {
  const sql = getDatabase();
  const rows = await sql<OrderRow[]>`
    SELECT ${sql.unsafe(orderColumns)}
    FROM orders
    WHERE order_number = ${orderNumber}
    LIMIT 1
  `;
  return rows[0] ? mapOrder(rows[0]) : null;
}

export async function findOrderByNumberAndEmail(
  orderNumber: string,
  email: string,
) {
  const sql = getDatabase();
  const rows = await sql<OrderRow[]>`
    SELECT ${sql.unsafe(orderColumns)}
    FROM orders
    WHERE order_number = ${orderNumber}
      AND LOWER(email) = ${email.trim().toLowerCase()}
    LIMIT 1
  `;
  return rows[0] ? mapOrder(rows[0]) : null;
}

export async function markOrderPaid(reference: string) {
  const sql = getDatabase();
  return sql.begin(async (transaction) => {
    const rows = await transaction<OrderRow[]>`
      UPDATE orders
      SET status = 'confirmed', paid_at = NOW()
      WHERE payment_reference = ${reference}
        AND status = 'pending_payment'
      RETURNING ${transaction.unsafe(orderColumns)}
    `;
    if (rows[0]) {
      await transaction`
        INSERT INTO order_status_events (
          order_number, from_status, to_status, note, changed_by
        )
        VALUES (
          ${rows[0].order_number}, 'pending_payment', 'confirmed',
          'Payment verified by Paystack.', 'system'
        )
      `;
      return { order: mapOrder(rows[0]), newlyPaid: true };
    }

    const existing = await transaction<OrderRow[]>`
      SELECT ${transaction.unsafe(orderColumns)}
      FROM orders
      WHERE payment_reference = ${reference}
      LIMIT 1
    `;
    if (!existing[0]) {
      throw new Error("The Paystack reference is not linked to an order.");
    }
    return { order: mapOrder(existing[0]), newlyPaid: false };
  });
}

export async function markOrderPaymentFailed(reference: string) {
  const sql = getDatabase();
  await sql.begin(async (transaction) => {
    const rows = await transaction<{ order_number: string; lines: CartLine[] }[]>`
      SELECT order_number, lines
      FROM orders
      WHERE payment_reference = ${reference}
        AND status = 'pending_payment'
      FOR UPDATE
    `;
    const order = rows[0];
    if (!order) return;

    for (const line of order.lines) {
      await transaction`
        UPDATE catalog_products
        SET stock_by_size = jsonb_set(
          stock_by_size,
          ARRAY[${line.size}],
          to_jsonb(COALESCE((stock_by_size ->> ${line.size})::INTEGER, 0) + ${line.quantity}),
          TRUE
        ),
        updated_at = NOW()
        WHERE id = ${line.productId}
      `;
    }
    await transaction`
      UPDATE orders
      SET status = 'payment_failed'
      WHERE payment_reference = ${reference}
        AND status = 'pending_payment'
    `;
    await transaction`
      INSERT INTO order_status_events (
        order_number, from_status, to_status, note, changed_by
      )
      VALUES (
        ${order.order_number}, 'pending_payment', 'payment_failed',
        'Payment was not completed.', 'system'
      )
    `;
  });
}

export async function listOrdersForEmail(email: string) {
  const sql = getDatabase();
  const rows = await sql<OrderRow[]>`
    SELECT ${sql.unsafe(accountOrderColumns)},
           order_refunds.status AS refund_status
    FROM orders
    LEFT JOIN order_refunds ON order_refunds.order_number = orders.order_number
    WHERE LOWER(orders.email) = ${email.trim().toLowerCase()}
      AND orders.status <> 'pending_payment'
      AND orders.status <> 'payment_failed'
    ORDER BY orders.created_at DESC
  `;
  return rows.map(mapOrder);
}

export async function listOrdersForAdmin(
  status: string | null,
  search: string,
) {
  const sql = getDatabase();
  const pattern = `%${search}%`;
  const rows = await sql<(OrderRow & { admin_note: string | null })[]>`
    SELECT ${sql.unsafe(orderColumns)}
    FROM orders
    WHERE (${status}::TEXT IS NULL OR status = ${status})
      AND (
        ${search} = ''
        OR order_number ILIKE ${pattern}
        OR email ILIKE ${pattern}
        OR full_name ILIKE ${pattern}
      )
    ORDER BY created_at DESC
    LIMIT 200
  `;
  return rows.map((row) => ({
    ...mapOrder(row),
    adminNote: row.admin_note,
  }));
}

export async function listOrderStatusEvents(orderNumber: string) {
  const sql = getDatabase();
  return sql<{
    id: number;
    from_status: OrderStatus | null;
    to_status: OrderStatus;
    note: string | null;
    changed_by: string;
    created_at: Date;
  }[]>`
    SELECT id, from_status, to_status, note, changed_by, created_at
    FROM order_status_events
    WHERE order_number = ${orderNumber}
    ORDER BY created_at ASC, id ASC
  `;
}

const allowedOrderTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  pending_payment: ["pending_payment"],
  payment_failed: ["payment_failed"],
  confirmed: ["confirmed", "processing", "shipped", "delivered"],
  processing: ["processing", "shipped", "delivered"],
  shipped: ["shipped", "delivered"],
  delivered: ["delivered"],
};

export class OrderStatusTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderStatusTransitionError";
  }
}

export async function updateOrderForAdmin(input: {
  orderNumber: string;
  status: OrderStatus;
  trackingNumber: string | null;
  trackingUrl: string | null;
  adminNote: string | null;
  note: string | null;
  changedBy: string;
}) {
  const sql = getDatabase();
  return sql.begin(async (transaction) => {
    const currentRows = await transaction<
      { status: OrderStatus; tracking_number: string | null; tracking_url: string | null }[]
    >`
      SELECT status, tracking_number, tracking_url
      FROM orders
      WHERE order_number = ${input.orderNumber}
      FOR UPDATE
    `;
    const current = currentRows[0];
    if (!current) return null;
    if (!allowedOrderTransitions[current.status].includes(input.status)) {
      throw new OrderStatusTransitionError(
        `An order cannot move from ${current.status} to ${input.status}.`,
      );
    }

    const rows = await transaction<OrderRow[]>`
      UPDATE orders
      SET status = ${input.status},
          tracking_number = ${input.trackingNumber},
          tracking_url = ${input.trackingUrl},
          admin_note = ${input.adminNote}
      WHERE order_number = ${input.orderNumber}
      RETURNING ${transaction.unsafe(orderColumns)}
    `;
    const changedStatus = current.status !== input.status;
    const changedTracking =
      current.tracking_number !== input.trackingNumber ||
      current.tracking_url !== input.trackingUrl;
    if (changedStatus || changedTracking) {
      await transaction`
        INSERT INTO order_status_events (
          order_number, from_status, to_status, note, changed_by
        )
        VALUES (
          ${input.orderNumber},
          ${changedStatus ? current.status : input.status},
          ${input.status},
          ${input.note ?? (changedStatus ? `Status changed to ${input.status}.` : "Tracking information updated.")},
          ${input.changedBy}
        )
      `;
    }
    return rows[0] ? mapOrder(rows[0]) : null;
  });
}
