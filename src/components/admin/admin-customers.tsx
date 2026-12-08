"use client";

import { useEffect, useState, type FormEvent } from "react";
import { formatNaira } from "@/shared/lib/format-naira";
import { toKobo } from "@/shared/types/money";

interface CustomerRow {
  email: string;
  fullName: string;
  phone: string;
  createdAt: string;
  orders: number;
  spentKobo: number;
  lastOrderAt: string | null;
}

function readError(body: unknown) {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : "Customers could not be loaded.";
}

export function AdminCustomers() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (submittedSearch) params.set("search", submittedSearch);
    fetch(`/api/admin/customers?${params}`, { cache: "no-store" })
      .then(async (response) => {
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new Error(readError(result));
        if (
          typeof result !== "object" ||
          result === null ||
          !("customers" in result) ||
          !Array.isArray(result.customers)
        ) {
          throw new Error("Customer service returned invalid data.");
        }
        return result.customers as CustomerRow[];
      })
      .then((result) => {
        if (active) setCustomers(result);
      })
      .catch((issue: unknown) => {
        if (active) setError(issue instanceof Error ? issue.message : "Customers could not be loaded.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [submittedSearch]);

  function searchCustomers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError("");
    setSubmittedSearch(search.trim());
  }

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-display text-4xl font-black uppercase">Customers</h1>
        <p className="mt-2 text-sm text-ink/70">
          Checkout orders are grouped by verified email when a customer signs in.
        </p>
      </header>
      <form onSubmit={searchCustomers} className="mb-6 flex flex-col gap-3 sm:flex-row">
        <label className="flex-1 text-sm">
          Search name, email or phone
          <input
            value={search}
            maxLength={120}
            onChange={(event) => setSearch(event.target.value)}
            className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
          />
        </label>
        <button
          type="submit"
          className="min-h-11 self-end bg-ink px-5 text-sm font-semibold text-paper"
        >
          Search
        </button>
      </form>

      {error && <p role="alert" className="mb-5 border-l-2 border-accent pl-3 text-sm">{error}</p>}
      {isLoading ? (
        <p role="status">Loading customers...</p>
      ) : customers.length === 0 ? (
        <p className="border-y border-ink/20 py-7 text-sm text-ink/65">
          No customer accounts match this search.
        </p>
      ) : (
        <div className="overflow-x-auto border-y border-ink/20">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="border-b border-ink/20 text-xs text-ink/65">
                <th scope="col" className="py-3 pr-4 font-medium">Customer</th>
                <th scope="col" className="py-3 pr-4 font-medium">Phone</th>
                <th scope="col" className="py-3 pr-4 font-medium">Orders</th>
                <th scope="col" className="py-3 pr-4 font-medium">Paid total</th>
                <th scope="col" className="py-3 font-medium">Last order</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.email} className="border-b border-ink/10 last:border-b-0">
                  <td className="py-4 pr-4">
                    <p className="font-medium">{customer.fullName || "Name not provided"}</p>
                    <p className="mt-1 font-mono text-xs text-ink/65">{customer.email}</p>
                  </td>
                  <td className="py-4 pr-4">{customer.phone || "Not provided"}</td>
                  <td className="py-4 pr-4 font-mono">{customer.orders}</td>
                  <td className="py-4 pr-4 font-mono">
                    {formatNaira(toKobo(customer.spentKobo))}
                  </td>
                  <td className="py-4">
                    {customer.lastOrderAt
                      ? new Date(customer.lastOrderAt).toLocaleDateString("en-NG")
                      : "No paid orders"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
