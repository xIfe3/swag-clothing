import type { CartLine, Order, OrderAddress, OrderContact } from "@/shared/types/commerce";

export interface PaymentInitializationInput {
  contact: OrderContact;
  address: OrderAddress;
  lines: readonly CartLine[];
  policiesAccepted: boolean;
}

export interface OrderService {
  initializePayment(input: PaymentInitializationInput): Promise<{
    accessCode: string;
    reference: string;
    orderNumber: string;
  }>;
  findByOrderNumberAndEmail(
    orderNumber: string,
    email: string,
  ): Promise<Order | null>;
  findByOrderNumber(orderNumber: string): Promise<Order | null>;
  listMyOrders(): Promise<readonly Order[]>;
}

export class OrderServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderServiceError";
  }
}

async function readError(response: Response, fallback: string) {
  const body: unknown = await response.json().catch(() => null);
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error;
  }
  return fallback;
}

export const orderService: OrderService = {
  async initializePayment(input) {
    const response = await fetch("/api/payments/initialize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contact: input.contact,
        address: input.address,
        policiesAccepted: input.policiesAccepted,
        lines: input.lines.map(({ productId, size, quantity }) => ({
          productId,
          size,
          quantity,
        })),
      }),
    });
    if (!response.ok) {
      throw new OrderServiceError(
        await readError(response, "Payment could not be started."),
      );
    }

    const result: unknown = await response.json();
    if (
      typeof result !== "object" ||
      result === null ||
      !("accessCode" in result) ||
      typeof result.accessCode !== "string" ||
      !("reference" in result) ||
      typeof result.reference !== "string" ||
      !("orderNumber" in result) ||
      typeof result.orderNumber !== "string"
    ) {
      throw new OrderServiceError("Payment service returned an invalid response.");
    }
    return {
      accessCode: result.accessCode,
      reference: result.reference,
      orderNumber: result.orderNumber,
    };
  },
  async findByOrderNumberAndEmail(orderNumber, email) {
    const query = new URLSearchParams({ orderNumber, email });
    const response = await fetch(`/api/orders/lookup?${query}`, {
      cache: "no-store",
    });
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new OrderServiceError(
        await readError(response, "Order tracking is temporarily unavailable."),
      );
    }
    const result = (await response.json()) as { order: Order };
    return result.order;
  },
  async findByOrderNumber(orderNumber) {
    const response = await fetch(
      `/api/orders/${encodeURIComponent(orderNumber)}`,
      { cache: "no-store" },
    );
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new OrderServiceError(
        await readError(response, "Order details could not be loaded."),
      );
    }
    const result = (await response.json()) as { order: Order };
    return result.order;
  },
  async listMyOrders() {
    const response = await fetch("/api/account/orders", { cache: "no-store" });
    if (!response.ok) {
      throw new OrderServiceError(
        await readError(response, "Order history could not be loaded."),
      );
    }
    const result = (await response.json()) as { orders: readonly Order[] };
    return result.orders;
  },
};
