import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { catalogService } from "@/features/catalog/services/catalog-service";
import type { GarmentSize } from "@/features/catalog/types";
import type { CartLine, OrderAddress, OrderContact } from "@/shared/types/commerce";
import { toCartLine } from "@/shared/types/commerce";
import { nigeriaStates } from "@/shared/config/delivery";
import { toKobo } from "@/shared/types/money";
import {
  createPendingOrder,
  InventoryReservationError,
  markOrderPaymentFailed,
} from "@/server/order-repository";
import { assertPaystackConfigured, initializePaystackTransaction } from "@/server/paystack";
import { assertOrderAccessConfigured } from "@/server/order-access";
import { getDeliveryFeeNgn, getStoreSettings } from "@/server/store-settings";
import { isRecord, isValidEmail, jsonError, readString } from "@/server/http";

const garmentSizes: readonly GarmentSize[] = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
];

function isGarmentSize(value: unknown): value is GarmentSize {
  return typeof value === "string" && garmentSizes.includes(value as GarmentSize);
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  if (!isRecord(payload) || !isRecord(payload.contact) || !isRecord(payload.address)) {
    return jsonError("Checkout details are incomplete.", 400);
  }

  const email = readString(payload.contact.email, 320)?.toLowerCase();
  const fullName = readString(payload.contact.fullName, 120);
  const phone = readString(payload.contact.phone, 32);
  const state = readString(payload.address.state, 80);
  const city = readString(payload.address.city, 120);
  const addressLine = readString(payload.address.addressLine, 240);
  const postalCode = typeof payload.address.postalCode === "string"
    ? payload.address.postalCode.trim().slice(0, 24)
    : "";

  if (
    !email ||
    !isValidEmail(email) ||
    !fullName ||
    !phone ||
    !/^[+()\d.\-\s]{7,32}$/.test(phone) ||
    !state ||
    !nigeriaStates.some((stateName) => stateName === state) ||
    !city ||
    !addressLine ||
    !Array.isArray(payload.lines) ||
    payload.lines.length === 0 ||
    payload.lines.length > 20
  ) {
    return jsonError("Enter valid contact, delivery, and item details.", 400);
  }
  if (payload.policiesAccepted !== true) {
    return jsonError("Accept the store policies before placing your order.", 400);
  }

  if (process.env.CATALOG_SOURCE !== "postgres") {
    return jsonError(
      "Live checkout requires the PostgreSQL catalog and inventory source.",
      503,
    );
  }
  if (!process.env.NEXT_PUBLIC_SITE_URL) {
    return jsonError("The site URL is not configured for payment callbacks.", 503);
  }

  try {
    assertPaystackConfigured();
    assertOrderAccessConfigured();
    const settings = await getStoreSettings();
    if (!settings.deliveryFees.approved) {
      return jsonError(
        "Checkout is not enabled until the store's delivery fees are approved.",
        503,
      );
    }
    if (!settings.policies.approved) {
      return jsonError(
        "Checkout is not enabled until the store's terms and policies are approved.",
        503,
      );
    }
    const products = await catalogService.listProducts();
    const lines: CartLine[] = [];

    for (const rawLine of payload.lines) {
      if (!isRecord(rawLine)) {
        return jsonError("One of the selected items is invalid.", 400);
      }
      const productId = readString(rawLine.productId, 120);
      const size = rawLine.size;
      const quantity = rawLine.quantity;
      if (
        !productId ||
        !isGarmentSize(size) ||
        typeof quantity !== "number" ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > 10
      ) {
        return jsonError("One of the selected items is invalid.", 400);
      }
      const product = products.find((item) => item.id === productId);
      const available = product?.stockBySize[size] ?? 0;
      if (!product || available < quantity) {
        return jsonError(
          "A selected size is no longer available. Review your bag and try again.",
          409,
        );
      }
      lines.push(toCartLine(product, size, quantity));
    }

    const contact: OrderContact = { email, fullName, phone };
    const address: OrderAddress = {
      state,
      city,
      addressLine,
      postalCode,
    };
    const subtotalKobo = toKobo(
      lines.reduce((total, line) => total + line.priceKobo * line.quantity, 0),
    );
    const deliveryFeeKobo = toKobo(getDeliveryFeeNgn(state, settings) * 100);
    const totalKobo = toKobo(subtotalKobo + deliveryFeeKobo);
    const reference = `SWG-${randomUUID().replace(/-/g, "").toUpperCase()}`;
    const orderNumber = `SWG-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`;
    const order = await createPendingOrder({
      orderNumber,
      paymentReference: reference,
      contact,
      address,
      lines,
      subtotalKobo,
      deliveryFeeKobo,
      totalKobo,
      policiesAccepted: payload.policiesAccepted === true,
    });

    try {
      const transaction = await initializePaystackTransaction({
        email,
        amountKobo: totalKobo,
        reference,
        orderNumber,
        callbackUrl: `${process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/api/payments/callback`,
      });
      return NextResponse.json({
        accessCode: transaction.accessCode,
        reference: transaction.reference,
        orderNumber: order.orderNumber,
      });
    } catch (issue) {
      await markOrderPaymentFailed(reference);
      console.error("Paystack transaction initialization failed", {
        orderNumber,
        issue,
      });
      return jsonError(
        "Payment could not be started. Please try again or contact support.",
        502,
      );
    }
  } catch (issue) {
    if (issue instanceof InventoryReservationError) {
      return jsonError(issue.message, 409);
    }
    console.error("Checkout initialization failed", issue);
    return jsonError(
      issue instanceof Error && issue.message.includes("not configured")
        ? issue.message
        : "Checkout is temporarily unavailable. Please try again.",
      issue instanceof Error && issue.message.includes("not configured") ? 503 : 500,
    );
  }
}
