"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  OrderServiceError,
  orderService,
} from "@/features/orders/services/order-service";
import type { Order } from "@/shared/types/commerce";
import { formatNaira } from "@/shared/lib/format-naira";

export function OrderHistory() {
  const [orders, setOrders] = useState<readonly Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadOrders() {
      try {
        const result = await orderService.listMyOrders();
        if (active) setOrders(result);
      } catch (issue) {
        if (active) {
          setError(issue instanceof OrderServiceError
            ? issue.message
            : "Order history could not be loaded.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadOrders();
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) return <p role="status">Loading order history...</p>;

  if (error.includes("Sign in")) {
    return (
      <div>
        <p className="text-sm text-ink/70">
          Sign in to view orders placed with your account.
        </p>
        <Link
          href="/account/login"
          className="mt-5 inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Sign in
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <p role="alert" className="border-l-2 border-accent pl-3 text-sm">
        {error}
      </p>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="border-y border-ink/20 py-10">
        <h2 className="font-display text-2xl font-bold uppercase">
          No orders yet
        </h2>
        <p className="mt-2 text-sm text-ink/70">
          Your first drop is waiting in the shop.
        </p>
        <Link
          href="/shop"
          className="mt-5 inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Shop the drop
        </Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-ink/15">
      {orders.map((order) => {
        const firstItem = order.lines[0];
        return (
          <li
            key={order.orderNumber}
            className="grid gap-4 py-5 sm:grid-cols-[72px_1fr_auto] sm:items-center"
          >
            <div className="relative aspect-[3/4] w-[72px] bg-ink/5">
              {firstItem?.imageUrl && (
                <Image
                  src={firstItem.imageUrl}
                  alt={firstItem.name}
                  fill
                  sizes="72px"
                  unoptimized
                  className="object-cover"
                />
              )}
            </div>
            <div>
              <p className="font-mono text-xs">{order.orderNumber}</p>
              <p className="mt-1 text-sm">
                {order.lines.length}{" "}
                {order.lines.length === 1 ? "item" : "items"} /{" "}
                {new Date(order.createdAt).toLocaleDateString("en-NG")}
              </p>
              <p className="mt-1 text-xs capitalize text-ink/65">
                {order.status}
              </p>
              {order.refundStatus && (
                <p className="mt-1 text-xs capitalize text-ink/65">
                  Refund: {order.refundStatus.replaceAll("_", " ")}
                </p>
              )}
              {order.trackingNumber && (
                <p className="mt-1 font-mono text-[11px] text-ink/65">
                  Tracking: {order.trackingNumber}
                </p>
              )}
            </div>
            <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
              <p className="font-mono text-sm">{formatNaira(order.totalKobo)}</p>
              <Link
                href={`/order-success/${encodeURIComponent(order.orderNumber)}`}
                className="min-h-10 inline-flex items-center text-xs underline underline-offset-4"
              >
                View order
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
