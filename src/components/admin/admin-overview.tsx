"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatNaira } from "@/shared/lib/format-naira";
import { toKobo } from "@/shared/types/money";

interface OverviewData {
  summary: {
    paidOrders: number;
    pendingOrders: number;
    revenueKobo: number;
    customers: number;
    activeProducts: number;
    lowStockProducts: number;
    soldOutProducts: number;
  };
  recentOrders: {
    orderNumber: string;
    email: string;
    fullName: string;
    totalKobo: number;
    status: string;
    createdAt: string;
  }[];
}

const statTitles: readonly [keyof OverviewData["summary"], string][] = [
  ["revenueKobo", "Paid revenue"],
  ["paidOrders", "Paid orders"],
  ["pendingOrders", "Awaiting payment"],
  ["activeProducts", "Active products"],
  ["lowStockProducts", "Low-stock products"],
  ["customers", "Customer accounts"],
];

export function AdminOverview() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (response) => {
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "Dashboard summary could not be loaded.";
          throw new Error(message);
        }
        return result as OverviewData;
      })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((issue: unknown) => {
        if (active) {
          setError(
            issue instanceof Error
              ? issue.message
              : "Dashboard summary could not be loaded.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) return <p role="alert" className="border-l-2 border-accent pl-3 text-sm">{error}</p>;
  if (!data) return <p role="status">Loading store activity...</p>;

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-display text-4xl font-black uppercase">Overview</h1>
        <p className="mt-2 text-sm text-ink/70">
          Orders, revenue and stock at a glance.
        </p>
      </header>

      <dl className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {statTitles.map(([key, title]) => (
          <div key={key} className="border-t border-ink/25 py-5">
            <dt className="text-sm text-ink/65">{title}</dt>
            <dd className="mt-2 font-mono text-2xl font-semibold">
              {key === "revenueKobo"
                ? formatNaira(toKobo(data.summary.revenueKobo))
                : data.summary[key]}
            </dd>
          </div>
        ))}
        <div className="border-t border-ink/25 py-5">
          <dt className="text-sm text-ink/65">Sold-out products</dt>
          <dd className="mt-2 font-mono text-2xl font-semibold">
            {data.summary.soldOutProducts}
          </dd>
        </div>
      </dl>

      <section className="mt-8">
        <div className="flex items-center justify-between border-b border-ink/25 pb-3">
          <h2 className="font-display text-2xl font-bold uppercase">Recent orders</h2>
          <Link href="/admin/orders" className="text-sm underline underline-offset-4">
            View all
          </Link>
        </div>
        {data.recentOrders.length === 0 ? (
          <p className="py-6 text-sm text-ink/65">Orders will appear here after checkout.</p>
        ) : (
          <ul>
            {data.recentOrders.map((order) => (
              <li
                key={order.orderNumber}
                className="grid gap-2 border-b border-ink/15 py-4 sm:grid-cols-[1fr_1.2fr_auto_auto] sm:items-center"
              >
                <Link
                  href="/admin/orders"
                  className="font-mono text-xs underline underline-offset-4"
                >
                  {order.orderNumber}
                </Link>
                <span className="truncate text-sm">{order.email}</span>
                <span className="text-xs capitalize text-ink/65">{order.status.replaceAll("_", " ")}</span>
                <span className="font-mono text-sm">
                  {formatNaira(toKobo(order.totalKobo))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
