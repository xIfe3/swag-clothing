import type { GarmentSize, Product } from "@/features/catalog/types";
import type { Kobo } from "@/shared/types/money";
import type { RefundStatus } from "@/shared/types/refund";

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  imageUrl: string;
  priceKobo: Kobo;
  size: GarmentSize;
  quantity: number;
  availableQuantity: number;
}

export interface OrderContact {
  email: string;
  fullName: string;
  phone: string;
}

export interface OrderAddress {
  state: string;
  city: string;
  addressLine: string;
  postalCode: string;
}

export type OrderStatus =
  | "pending_payment"
  | "payment_failed"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered";

export interface Order {
  orderNumber: string;
  email: string;
  contact: OrderContact;
  address: OrderAddress;
  lines: readonly CartLine[];
  subtotalKobo: Kobo;
  deliveryFeeKobo: Kobo;
  totalKobo: Kobo;
  status: OrderStatus;
  createdAt: string;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  refundStatus?: RefundStatus | null;
}

export interface OrderStatusEvent {
  id: number;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  changedBy: string;
  createdAt: string;
}

export function toCartLine(
  product: Product,
  size: GarmentSize,
  quantity: number,
): CartLine {
  return {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    sku: product.sku,
    imageUrl: product.imageUrls[0] ?? "",
    priceKobo: product.priceKobo,
    size,
    quantity,
    availableQuantity: product.stockBySize[size] ?? 0,
  };
}
