"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  AccountServiceError,
  accountService,
} from "@/features/account/services/account-service";
import type { Order } from "@/shared/types/commerce";
import { formatNaira } from "@/shared/lib/format-naira";
import { toKobo } from "@/shared/types/money";
import { useClientHydrated } from "@/shared/lib/use-client-hydrated";

interface CustomerProfile {
  email: string;
  fullName: string;
  phone: string;
  createdAt: string;
}

function readError(body: unknown, fallback: string) {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

export function AccountPanel() {
  const isClientHydrated = useClientHydrated();
  const accountSnapshot = useSyncExternalStore(
    accountService.subscribe,
    accountService.getSnapshot,
    accountService.getServerSnapshot,
  );
  const email = isClientHydrated ? accountSnapshot.value : null;
  const isReady = isClientHydrated && accountSnapshot.hydrated;
  const error = accountSnapshot.error;
  const [sessionError, setSessionError] = useState("");
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<readonly Order[]>([]);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [dashboardMessage, setDashboardMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    const [profileResponse, ordersResponse] = await Promise.all([
      fetch("/api/account/profile", { cache: "no-store" }),
      fetch("/api/account/orders", { cache: "no-store" }),
    ]);
    const [profileBody, ordersBody]: [unknown, unknown] = await Promise.all([
      profileResponse.json().catch(() => null),
      ordersResponse.json().catch(() => null),
    ]);
    if (!profileResponse.ok) {
      throw new Error(readError(profileBody, "Your profile could not be loaded."));
    }
    if (!ordersResponse.ok) {
      throw new Error(readError(ordersBody, "Your orders could not be loaded."));
    }
    if (
      typeof profileBody !== "object" ||
      profileBody === null ||
      !("profile" in profileBody) ||
      typeof profileBody.profile !== "object" ||
      profileBody.profile === null ||
      !("fullName" in profileBody.profile) ||
      typeof profileBody.profile.fullName !== "string" ||
      !("phone" in profileBody.profile) ||
      typeof profileBody.profile.phone !== "string" ||
      !("email" in profileBody.profile) ||
      typeof profileBody.profile.email !== "string" ||
      typeof ordersBody !== "object" ||
      ordersBody === null ||
      !("orders" in ordersBody) ||
      !Array.isArray(ordersBody.orders)
    ) {
      throw new Error("Account service returned invalid information.");
    }
    return {
      profile: profileBody.profile as CustomerProfile,
      orders: ordersBody.orders as Order[],
    };
  }, []);

  useEffect(() => {
    let active = true;
    accountService.refreshSession().catch((issue: unknown) => {
      if (active) {
        setSessionError(
          issue instanceof AccountServiceError
            ? issue.message
            : "Account session could not be verified.",
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!email) return;
    let active = true;
    loadDashboard()
      .then(({ profile: nextProfile, orders: nextOrders }) => {
        if (!active) return;
        setProfile(nextProfile);
        setOrders(nextOrders);
      })
      .catch((issue: unknown) => {
        if (!active) return;
        setDashboardError(
          issue instanceof Error
            ? issue.message
            : "Account details could not be loaded.",
        );
      });
    return () => {
      active = false;
    };
  }, [email, loadDashboard]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setDashboardError("");
    setDashboardMessage("");
    setIsSavingProfile(true);
    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profile.fullName,
          phone: profile.phone,
        }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(readError(result, "Profile could not be saved."));
      }
      if (
        typeof result !== "object" ||
        result === null ||
        !("profile" in result)
      ) {
        throw new Error("Account service returned an invalid profile.");
      }
      setProfile(result.profile as CustomerProfile);
      setDashboardMessage("Your profile has been updated.");
    } catch (issue) {
      setDashboardError(
        issue instanceof Error ? issue.message : "Profile could not be saved.",
      );
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function signOut() {
    setSessionError("");
    try {
      await accountService.signOut();
    } catch (issue) {
      setSessionError(
        issue instanceof AccountServiceError
          ? issue.message
          : "Sign-out could not be completed.",
      );
    }
  }

  if (!isReady) {
    return <p role="status">Loading account...</p>;
  }

  if (!email) {
    return (
      <div>
        {(error || sessionError) && (
          <p role="alert" className="mb-5 border-l-2 border-accent pl-3 text-sm">
            {error || sessionError}
          </p>
        )}
        <p className="max-w-xl text-sm leading-6 text-ink/75">
          Sign in to manage your account and view orders. You can also track a
          guest order with its number and checkout email.
        </p>
        <div className="mt-6 flex flex-wrap gap-5">
          <Link
            href="/account/login"
            className="inline-flex min-h-12 items-center bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink"
          >
            Sign in
          </Link>
          <Link
            href="/track-order"
            className="inline-flex min-h-12 items-center text-sm underline underline-offset-4"
          >
            Track an order
          </Link>
        </div>
      </div>
    );
  }

  const totalSpent = orders.reduce(
    (total, order) => total + order.totalKobo,
    0,
  );
  return (
    <div>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-sm text-ink/70">Signed in as</p>
          <p className="mt-1 font-mono">{email}</p>
          <h2 className="mt-5 font-display text-3xl font-bold uppercase">
            {profile?.fullName ? `Welcome, ${profile.fullName}` : "Your account"}
          </h2>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="min-h-11 text-sm underline underline-offset-4"
        >
          Sign out
        </button>
      </header>

      {dashboardError && (
        <p role="alert" className="mb-5 border-l-2 border-accent pl-3 text-sm">
          {dashboardError}
        </p>
      )}
      {dashboardMessage && (
        <p role="status" className="mb-5 border-l-2 border-ink pl-3 text-sm">
          {dashboardMessage}
        </p>
      )}
      {(error || sessionError) && (
        <p role="alert" className="mb-5 border-l-2 border-accent pl-3 text-sm">
          {error || sessionError}
        </p>
      )}

      {!profile && !dashboardError ? (
        <p role="status">Loading your account...</p>
      ) : profile ? (
        <>
          <dl className="grid gap-x-8 border-y border-ink/20 sm:grid-cols-3">
            <div className="py-4">
              <dt className="text-xs text-ink/65">Orders</dt>
              <dd className="mt-1 font-mono text-2xl">
                <Link
                  href="/account/orders"
                  className="underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                >
                  {orders.length}
                  <span className="sr-only"> view orders</span>
                </Link>
              </dd>
            </div>
            <div className="py-4">
              <dt className="text-xs text-ink/65">Total paid</dt>
              <dd className="mt-1 font-mono text-2xl">
                {formatNaira(toKobo(totalSpent))}
              </dd>
            </div>
            <div className="py-4">
              <dt className="text-xs text-ink/65">Wishlist</dt>
              <dd className="mt-1">
                <Link href="/wishlist" className="text-sm underline underline-offset-4">
                  View saved items
                </Link>
              </dd>
            </div>
          </dl>

          <form onSubmit={saveProfile} className="mt-9 grid max-w-3xl gap-4 sm:grid-cols-2">
            <h3 className="font-display text-2xl font-bold uppercase sm:col-span-2">
              Your details
            </h3>
            <label className="text-sm">
              Name
              <input
                required
                maxLength={120}
                value={profile.fullName}
                onChange={(event) =>
                  setProfile({ ...profile, fullName: event.target.value })
                }
                className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
              />
            </label>
            <label className="text-sm">
              Phone number
              <input
                type="tel"
                required
                maxLength={32}
                value={profile.phone}
                onChange={(event) =>
                  setProfile({ ...profile, phone: event.target.value })
                }
                className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
              />
            </label>
            <p className="text-sm sm:col-span-2">
              Email: <span className="font-mono">{profile.email}</span>
            </p>
            <button
              type="submit"
              disabled={isSavingProfile}
              className="min-h-11 w-fit bg-ink px-5 text-sm font-semibold text-paper disabled:opacity-60"
            >
              {isSavingProfile ? "Saving..." : "Save details"}
            </button>
          </form>
        </>
      ) : (
        <p className="text-sm text-ink/70">
          Account details are unavailable right now. Try loading the page again.
        </p>
      )}
    </div>
  );
}
