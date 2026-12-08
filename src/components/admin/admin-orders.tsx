"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Order, OrderStatus, OrderStatusEvent } from "@/shared/types/commerce";
import { formatNaira } from "@/shared/lib/format-naira";
import { toKobo } from "@/shared/types/money";
import type { OrderRefund } from "@/shared/types/refund";

type AdminOrder = Order & { adminNote: string | null };
interface OrderDetail {
  order: Order;
  adminNote: string;
  statusHistory: OrderStatusEvent[];
  refund: OrderRefund | null;
}

const statuses = [
  "confirmed",
  "processing",
  "shipped",
  "delivered",
] as const satisfies readonly OrderStatus[];

function readError(body: unknown, fallback: string) {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

export function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<string>("");
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [status, setStatus] = useState<OrderStatus>("confirmed");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [eventNote, setEventNote] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefunding, setIsRefunding] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadOrders = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (submittedSearch) params.set("search", submittedSearch);
    const response = await fetch(`/api/admin/orders?${params}`, { cache: "no-store" });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new Error(readError(result, "Orders could not be loaded."));
    if (
      typeof result !== "object" ||
      result === null ||
      !("orders" in result) ||
      !Array.isArray(result.orders)
    ) {
      throw new Error("Order service returned invalid data.");
    }
    return result.orders as AdminOrder[];
  }, [statusFilter, submittedSearch]);

  useEffect(() => {
    let active = true;
    async function refreshOrders() {
      try {
        const nextOrders = await loadOrders();
        if (active) setOrders(nextOrders);
      } catch (issue) {
        if (active) setError(issue instanceof Error ? issue.message : "Orders could not be loaded.");
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void refreshOrders();
    return () => {
      active = false;
    };
  }, [loadOrders]);

  useEffect(() => {
    if (!selectedOrder) return;
    let active = true;
    fetch(`/api/admin/orders/${encodeURIComponent(selectedOrder)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new Error(readError(result, "Order details could not be loaded."));
        return result as OrderDetail;
      })
      .then((result) => {
        if (!active) return;
        setDetail(result);
        setStatus(result.order.status);
        setTrackingNumber(result.order.trackingNumber ?? "");
        setTrackingUrl(result.order.trackingUrl ?? "");
        setAdminNote(result.adminNote ?? "");
        setEventNote("");
      })
      .catch((issue: unknown) => {
        if (active) setError(issue instanceof Error ? issue.message : "Order details could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [selectedOrder]);

  async function saveOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedOrder) return;
    setError("");
    setMessage("");
    setIsSaving(true);
    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(selectedOrder)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            trackingNumber,
            trackingUrl,
            adminNote,
            note: eventNote,
          }),
        },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Order could not be updated."));
      setMessage("Order updated.");
      const [detailResponse] = await Promise.all([
        fetch(`/api/admin/orders/${encodeURIComponent(selectedOrder)}`, {
          cache: "no-store",
        }),
        loadOrders().then((nextOrders) => setOrders(nextOrders)),
      ]);
      const refreshed: unknown = await detailResponse.json().catch(() => null);
      if (!detailResponse.ok) {
        throw new Error(readError(refreshed, "Updated order could not be reloaded."));
      }
      setDetail(refreshed as OrderDetail);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Order could not be updated.");
    } finally {
      setIsSaving(false);
    }
  }

  async function requestRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedOrder || !detail || detail.refund) return;
    if (!window.confirm(`Request a full Paystack refund of ${formatNaira(detail.order.totalKobo)}?`)) {
      return;
    }
    setError("");
    setMessage("");
    setIsRefunding(true);
    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(selectedOrder)}/refund`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: refundReason }),
        },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Refund could not be requested."));
      if (
        typeof result !== "object" ||
        result === null ||
        !("refund" in result) ||
        typeof result.refund !== "object" ||
        result.refund === null
      ) {
        throw new Error("Refund service returned invalid information.");
      }
      setDetail({ ...detail, refund: result.refund as OrderRefund });
      setRefundReason("");
      setMessage("Refund request sent to Paystack. Check its status before taking further action.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Refund could not be requested.");
    } finally {
      setIsRefunding(false);
    }
  }

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-display text-4xl font-black uppercase">Orders</h1>
        <p className="mt-2 text-sm text-ink/70">
          Review payments, update fulfillment, and save carrier tracking details.
        </p>
      </header>
      {error && <p role="alert" className="mb-5 border-l-2 border-accent pl-3 text-sm">{error}</p>}
      {message && <p role="status" className="mb-5 border-l-2 border-ink pl-3 text-sm">{message}</p>}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setIsLoading(true);
          setError("");
          setSubmittedSearch(search.trim());
        }}
        className="mb-6 grid gap-3 sm:grid-cols-[1fr_200px_auto]"
      >
        <label className="text-sm">
          Search orders
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            maxLength={120}
            className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
          />
        </label>
        <label className="text-sm">
          Payment and fulfillment status
          <select
            value={statusFilter}
            onChange={(event) => {
              setIsLoading(true);
              setError("");
              setStatusFilter(event.target.value);
            }}
            className="mt-2 min-h-11 w-full border border-ink/25 bg-paper px-3"
          >
            <option value="">All statuses</option>
            <option value="pending_payment">Awaiting payment</option>
            <option value="payment_failed">Payment failed</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
          </select>
        </label>
        <button
          type="submit"
          className="min-h-11 self-end bg-ink px-5 text-sm font-semibold text-paper"
        >
          Search
        </button>
      </form>

      {isLoading ? (
        <p role="status">Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="border-y border-ink/20 py-7 text-sm text-ink/65">
          No orders match those filters.
        </p>
      ) : (
        <div className="grid gap-8 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <ul className="max-h-[70vh] overflow-y-auto border-y border-ink/20">
            {orders.map((order) => (
              <li key={order.orderNumber} className="border-b border-ink/15 last:border-b-0">
                <button
                  type="button"
                  onClick={() => {
                    setDetail(null);
                    setError("");
                    setSelectedOrder(order.orderNumber);
                  }}
                  aria-pressed={selectedOrder === order.orderNumber}
                  className={`grid min-h-20 w-full gap-1 px-3 py-3 text-left sm:grid-cols-[1fr_auto] ${
                    selectedOrder === order.orderNumber ? "bg-ink text-paper" : "hover:bg-ink/5"
                  }`}
                >
                  <span className="font-mono text-sm font-semibold">
                    {order.orderNumber}
                  </span>
                  <span className="font-mono text-sm sm:text-right">
                    {formatNaira(toKobo(order.totalKobo))}
                  </span>
                  <span className="truncate text-sm opacity-80">{order.email}</span>
                  <span className="text-xs capitalize opacity-70 sm:text-right">
                    {order.status.replaceAll("_", " ")}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {!detail ? (
            <p className="py-4 text-sm text-ink/65">Select an order to view details.</p>
          ) : (
            <section className="border-t border-ink/25 pt-4">
              <h2 className="font-display text-2xl font-bold uppercase">
                {detail.order.orderNumber}
              </h2>
              <p className="mt-2 text-sm">{detail.order.contact.fullName}</p>
              <p className="text-sm text-ink/65">{detail.order.email} / {detail.order.contact.phone}</p>
              <p className="mt-2 text-sm leading-6">
                {detail.order.address.addressLine}, {detail.order.address.city},{" "}
                {detail.order.address.state} {detail.order.address.postalCode}
              </p>
              <ul className="my-5 border-y border-ink/15 py-3">
                {detail.order.lines.map((line) => (
                  <li
                    key={`${line.productId}-${line.size}`}
                    className="flex justify-between gap-4 py-1 text-sm"
                  >
                    <span>{line.quantity} x {line.name} / {line.size}</span>
                    <span className="font-mono">
                      {formatNaira(toKobo(line.priceKobo * line.quantity))}
                    </span>
                  </li>
                ))}
              </ul>

              <form onSubmit={saveOrder} className="space-y-4">
                <label className="block text-sm">
                  Fulfillment status
                  <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value as OrderStatus)}
                    disabled={detail.order.status === "pending_payment" || detail.order.status === "payment_failed"}
                    className="mt-2 min-h-11 w-full border border-ink/25 bg-paper px-3"
                  >
                    {!statuses.includes(detail.order.status as (typeof statuses)[number]) && (
                      <option value={detail.order.status} disabled>
                        {detail.order.status.replaceAll("_", " ")}
                      </option>
                    )}
                    {statuses.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  Tracking number
                  <input
                    value={trackingNumber}
                    maxLength={80}
                    onChange={(event) => setTrackingNumber(event.target.value)}
                    className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
                  />
                </label>
                <label className="block text-sm">
                  Carrier tracking URL (HTTPS)
                  <input
                    type="url"
                    value={trackingUrl}
                    maxLength={500}
                    onChange={(event) => setTrackingUrl(event.target.value)}
                    className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
                  />
                </label>
                <label className="block text-sm">
                  Private admin note
                  <textarea
                    rows={3}
                    value={adminNote}
                    maxLength={3000}
                    onChange={(event) => setAdminNote(event.target.value)}
                    className="mt-2 w-full border border-ink/25 bg-transparent px-3 py-2"
                  />
                </label>
                <label className="block text-sm">
                  Customer-visible status note
                  <input
                    value={eventNote}
                    maxLength={500}
                    onChange={(event) => setEventNote(event.target.value)}
                    className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
                  />
                </label>
                <button
                  type="submit"
                  disabled={
                    isSaving ||
                    detail.order.status === "pending_payment" ||
                    detail.order.status === "payment_failed"
                  }
                  className="min-h-11 bg-ink px-5 text-sm font-semibold text-paper disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : "Save order"}
                </button>
              </form>

              <div className="mt-8">
                <h3 className="font-display text-xl font-bold uppercase">Order timeline</h3>
                {detail.statusHistory.length === 0 ? (
                  <p className="mt-3 text-sm text-ink/60">No status updates yet.</p>
                ) : (
                  <ol className="mt-3">
                    {detail.statusHistory.map((event) => (
                      <li key={event.id} className="border-t border-ink/15 py-3">
                        <p className="text-sm capitalize">
                          {event.toStatus.replaceAll("_", " ")}
                          {event.note ? ` / ${event.note}` : ""}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-ink/60">
                          {new Date(event.createdAt).toLocaleString("en-NG")}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <section className="mt-8 border-t border-ink/20 pt-5">
                <h3 className="font-display text-xl font-bold uppercase">Payment refund</h3>
                {detail.refund ? (
                  <div className="mt-3 border-l-2 border-accent pl-3 text-sm">
                    <p className="font-semibold capitalize">
                      {detail.refund.status.replaceAll("_", " ")}
                    </p>
                    <p className="mt-1">
                      Full refund {formatNaira(toKobo(detail.refund.amountKobo))}
                    </p>
                    {detail.refund.status === "needs_review" && (
                      <p className="mt-2">
                        Check the Paystack dashboard before taking any further action. Do not retry this refund.
                      </p>
                    )}
                    {detail.refund.providerMessage && (
                      <p className="mt-2 text-ink/65">{detail.refund.providerMessage}</p>
                    )}
                  </div>
                ) : detail.order.status === "pending_payment" ||
                  detail.order.status === "payment_failed" ? (
                  <p className="mt-3 text-sm text-ink/65">Only paid orders can be refunded.</p>
                ) : (
                  <form onSubmit={requestRefund} className="mt-3 space-y-3">
                    <label className="block text-sm">
                      Refund reason
                      <textarea
                        required
                        rows={2}
                        maxLength={100}
                        value={refundReason}
                        onChange={(event) => setRefundReason(event.target.value)}
                        className="mt-2 w-full border border-ink/25 bg-transparent px-3 py-2"
                      />
                    </label>
                    <p className="text-xs leading-5 text-ink/65">
                      This requests a full refund through Paystack. Refund requests cannot be retried from the dashboard if the provider response is uncertain.
                    </p>
                    <button
                      type="submit"
                      disabled={isRefunding || !refundReason.trim()}
                      className="min-h-11 border border-ink px-5 text-sm font-semibold disabled:opacity-50"
                    >
                      {isRefunding ? "Requesting refund..." : "Request full refund"}
                    </button>
                  </form>
                )}
              </section>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
