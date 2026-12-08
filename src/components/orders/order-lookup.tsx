"use client";

import { useState, type FormEvent } from "react";
import type { Order } from "@/shared/types/commerce";
import { orderService, OrderServiceError } from "@/features/orders/services/order-service";
import { OrderTimeline } from "@/components/orders/order-timeline";

export function OrderLookup({
  initialOrderNumber,
  initialEmail,
}: {
  initialOrderNumber: string;
  initialEmail: string;
}) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [email, setEmail] = useState(initialEmail);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setOrder(null);
    setIsSearching(true);
    try {
      const found = await orderService.findByOrderNumberAndEmail(
        orderNumber,
        email,
      );
      if (!found) {
        setError("No matching order found. Check the order number and email.");
        return;
      }
      setOrder(found);
    } catch (issue) {
      setError(
        issue instanceof OrderServiceError
          ? issue.message
          : "Order tracking is temporarily unavailable.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_1.2fr]">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="tracking-number" className="mb-2 block text-sm">
            Order number
          </label>
          <input
            id="tracking-number"
            required
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            className="min-h-12 w-full border border-ink/25 bg-transparent px-3 font-mono text-sm"
          />
        </div>
        <div>
          <label htmlFor="tracking-email" className="mb-2 block text-sm">
            Checkout email
          </label>
          <input
            id="tracking-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm"
          />
        </div>
        {error && (
          <p role="alert" className="border-l-2 border-accent pl-3 text-sm">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isSearching}
          className="min-h-12 bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink disabled:cursor-wait disabled:opacity-60"
        >
          {isSearching ? "Looking up order..." : "Track order"}
        </button>
      </form>

      {order ? (
        <section
          aria-live="polite"
          className="border-t border-ink/20 pt-5"
        >
          <p className="font-mono text-xs">ORDER {order.orderNumber}</p>
          <h2 className="mt-2 font-display text-3xl font-bold uppercase">
            {order.status === "confirmed" ? "Order confirmed" : "Order status"}
          </h2>
          <p className="mt-2 text-sm text-ink/70">
            Updates for {order.email}
          </p>
          <OrderTimeline status={order.status} />
        </section>
      ) : (
        <div className="border-t border-ink/20 pt-5">
          <h2 className="font-display text-2xl font-bold uppercase">
            Find your order
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-ink/70">
            Enter the order number from your confirmation and the email used at
            checkout.
          </p>
        </div>
      )}
    </div>
  );
}
