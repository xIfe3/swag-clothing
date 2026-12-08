export type RefundStatus =
  | "requesting"
  | "pending"
  | "processed"
  | "failed"
  | "needs_review";

export interface OrderRefund {
  id: string;
  orderNumber: string;
  amountKobo: number;
  status: RefundStatus;
  reason: string;
  providerRefundId: string | null;
  requestedBy: string;
  providerMessage: string | null;
  createdAt: string;
  updatedAt: string;
  processedAt: string | null;
}
