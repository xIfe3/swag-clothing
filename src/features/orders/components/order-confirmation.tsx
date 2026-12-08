"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Order } from "@/shared/types/commerce";
import { orderService, OrderServiceError } from "@/features/orders/services/order-service";
import { OrderTimeline } from "@/components/orders/order-timeline";
import { formatNaira } from "@/shared/lib/format-naira";
import { toKobo } from "@/shared/types/money";

export function OrderConfirmation({
  orderNumber,
}: {
  orderNumber: string;
}) {
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    orderService
      .findByOrderNumber(orderNumber)
      .then((result) => {
        if (active) setOrder(result);
      })
      .catch((issue: unknown) => {
        if (active) {
          setError(
            issue instanceof OrderServiceError
              ? issue.message
              : "Order details could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderNumber]);

  if (isLoading) return <p role="status">Loading order details...</p>;

  if (error || !order) {
    return (
      <div className="border-y border-ink/20 py-10">
        <h2 className="font-display text-3xl font-bold uppercase">
          Order not found
        </h2>
        <p role={error ? "alert" : "status"} className="mt-3 text-sm text-ink/75">
          {error || "This order could not be found or has not been paid."}
        </p>
        <Link
          href="/track-order"
          className="mt-5 inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Track an order
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_0.8fr]">
      <section>
        <p className="font-mono text-xs">ORDER {order.orderNumber}</p>
        <h2 className="mt-3 font-display text-4xl font-black uppercase sm:text-5xl">
          Order received
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-6 text-ink/75">
          Payment is confirmed by Paystack. Use the order number to check
          delivery progress.
        </p>
        <OrderTimeline status={order.status} />
        {order.trackingNumber && (
          <p className="mt-5 text-sm">
            Carrier tracking number:{" "}
            <span className="font-mono">{order.trackingNumber}</span>
          </p>
        )}
        {order.trackingUrl && (
          <a
            href={order.trackingUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex min-h-10 items-center text-sm underline underline-offset-4"
          >
            Open carrier tracking
          </a>
        )}
        <Link
          href={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
          className="mt-7 inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Track this order
        </Link>
      </section>

      <aside className="border-t border-ink/20 pt-5">
        <h2 className="font-display text-2xl font-bold uppercase">
          Order summary
        </h2>
        <ul className="mt-5 divide-y divide-ink/15">
          {order.lines.map((line) => (
            <li
              key={`${line.productId}-${line.size}`}
              className="grid grid-cols-[64px_1fr_auto] gap-3 py-4"
            >
              <div className="relative aspect-[3/4] bg-ink/5">
                {line.imageUrl && (
                  <Image
                    src={line.imageUrl}
                    alt={line.name}
                    fill
                    sizes="64px"
                    unoptimized
                    className="object-cover"
                  />
                )}
              </div>
              <div>
                <p className="text-sm font-medium">{line.name}</p>
                <p className="mt-1 font-mono text-xs">
                  {line.size} / QTY {line.quantity}
                </p>
              </div>
              <p className="font-mono text-xs">
                {formatNaira(toKobo(line.priceKobo * line.quantity))}
              </p>
            </li>
          ))}
        </ul>
        <dl className="space-y-3 border-t border-ink/20 pt-4 font-mono text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatNaira(order.subtotalKobo)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd>{formatNaira(order.deliveryFeeKobo)}</dd>
          </div>
          <div className="flex justify-between border-t border-ink/20 pt-3 font-bold">
            <dt>Total</dt>
            <dd>{formatNaira(order.totalKobo)}</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}
