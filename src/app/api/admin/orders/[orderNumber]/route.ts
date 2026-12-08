import { NextRequest, NextResponse } from "next/server";
import { accountCookieName } from "@/server/auth";
import { getAdminEmailFromToken } from "@/server/admin-auth";
import {
  findOrderByNumber,
  listOrderStatusEvents,
  OrderStatusTransitionError,
  updateOrderForAdmin,
} from "@/server/order-repository";
import { getDatabase } from "@/server/db";
import type { OrderStatus } from "@/shared/types/commerce";
import { isRecord, jsonError, readString } from "@/server/http";
import { getOrderRefund } from "@/server/refund-repository";

const manageableStatuses: readonly OrderStatus[] = [
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

function trackingUrl(value: unknown) {
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 500) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> },
) {
  const token = request.cookies.get(accountCookieName)?.value;
  const { orderNumber } = await context.params;
  if (orderNumber.length > 80) return jsonError("Order number is invalid.", 400);

  try {
    const adminEmail = await getAdminEmailFromToken(token);
    if (!adminEmail) return jsonError("Admin access is required.", 401);
    const order = await findOrderByNumber(orderNumber);
    if (!order) return jsonError("Order was not found.", 404);
    const sql = getDatabase();
    const [events, sqlOrder, refund] = await Promise.all([
      listOrderStatusEvents(orderNumber),
      sql<{ admin_note: string | null }[]>`
        SELECT admin_note FROM orders WHERE order_number = ${orderNumber}
      `,
      getOrderRefund(orderNumber),
    ]);
    return NextResponse.json({
      order,
      adminNote: sqlOrder[0]?.admin_note ?? "",
      refund,
      statusHistory: events.map((event) => ({
        id: event.id,
        fromStatus: event.from_status,
        toStatus: event.to_status,
        note: event.note,
        changedBy: event.changed_by,
        createdAt: event.created_at.toISOString(),
      })),
    });
  } catch (issue) {
    console.error("Admin order details lookup failed", issue);
    return jsonError("Order details could not be loaded.", 503);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> },
) {
  const token = request.cookies.get(accountCookieName)?.value;
  const { orderNumber } = await context.params;
  if (orderNumber.length > 80) return jsonError("Order number is invalid.", 400);

  try {
    const adminEmail = await getAdminEmailFromToken(token);
    if (!adminEmail) return jsonError("Admin access is required.", 401);

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Request body must be valid JSON.", 400);
    }
    if (!isRecord(payload) || !manageableStatuses.includes(payload.status as OrderStatus)) {
      return jsonError("Choose a valid fulfillment status.", 400);
    }
    const trackingNumber =
      payload.trackingNumber === null || payload.trackingNumber === ""
        ? null
        : readString(payload.trackingNumber, 80);
    const carrierUrl = trackingUrl(payload.trackingUrl);
    const adminNote =
      payload.adminNote === null || payload.adminNote === ""
        ? null
        : readString(payload.adminNote, 3000);
    const note =
      payload.note === null || payload.note === ""
        ? null
        : readString(payload.note, 500);
    if (
      (payload.trackingNumber !== null &&
        payload.trackingNumber !== "" &&
        !trackingNumber) ||
      carrierUrl === undefined ||
      (payload.adminNote !== null &&
        payload.adminNote !== "" &&
        !adminNote) ||
      (payload.note !== null && payload.note !== "" && !note)
    ) {
      return jsonError("Review the tracking details and order notes.", 400);
    }

    const order = await updateOrderForAdmin({
      orderNumber,
      status: payload.status as OrderStatus,
      trackingNumber,
      trackingUrl: carrierUrl,
      adminNote,
      note,
      changedBy: adminEmail,
    });
    if (!order) return jsonError("Order was not found.", 404);
    return NextResponse.json({ order });
  } catch (issue) {
    if (issue instanceof OrderStatusTransitionError) {
      return jsonError(issue.message, 409);
    }
    console.error("Admin order update failed", issue);
    return jsonError("Order could not be updated.", 503);
  }
}
