"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { StoreSettings } from "@/shared/types/store-settings";

function readError(body: unknown, fallback: string) {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

export function AdminSettings() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/settings", { cache: "no-store" })
      .then(async (response) => {
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new Error(readError(result, "Settings could not be loaded."));
        if (
          typeof result !== "object" ||
          result === null ||
          !("settings" in result)
        ) {
          throw new Error("Store settings returned invalid data.");
        }
        return result.settings as StoreSettings;
      })
      .then((result) => {
        if (active) setSettings(result);
      })
      .catch((issue: unknown) => {
        if (active) setError(issue instanceof Error ? issue.message : "Settings could not be loaded.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;
    setError("");
    setMessage("");
    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Settings could not be saved."));
      if (
        typeof result !== "object" ||
        result === null ||
        !("settings" in result)
      ) {
        throw new Error("Store settings returned invalid data.");
      }
      setSettings(result.settings as StoreSettings);
      setMessage("Store settings saved.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Settings could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function uploadLogo(file: File) {
    setError("");
    setMessage("");
    setIsUploading(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/admin/images", {
        method: "POST",
        body,
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Logo upload failed."));
      if (
        typeof result !== "object" ||
        result === null ||
        !("url" in result) ||
        typeof result.url !== "string"
      ) {
        throw new Error("Image service returned an invalid URL.");
      }
      const logoUrl = result.url;
      setSettings((current) =>
        current
          ? {
              ...current,
              profile: { ...current.profile, logoUrl },
            }
          : current,
      );
      setMessage("Logo uploaded to your store.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Logo upload failed.");
    } finally {
      setIsUploading(false);
    }
  }

  if (isLoading) return <p role="status">Loading store settings...</p>;
  if (!settings) {
    return (
      <div>
        <h1 className="font-display text-4xl font-black uppercase">Store settings</h1>
        {error && <p role="alert" className="mt-5 border-l-2 border-accent pl-3 text-sm">{error}</p>}
      </div>
    );
  }

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-display text-4xl font-black uppercase">Store settings</h1>
        <p className="mt-2 text-sm text-ink/70">
          Business contact details, delivery pricing, and the customer-facing policy text.
        </p>
      </header>
      {error && <p role="alert" className="mb-5 border-l-2 border-accent pl-3 text-sm">{error}</p>}
      {message && <p role="status" className="mb-5 border-l-2 border-ink pl-3 text-sm">{message}</p>}

      <form onSubmit={saveSettings} className="max-w-4xl space-y-10">
        <section>
          <h2 className="border-b border-ink/25 pb-3 font-display text-2xl font-bold uppercase">
            Store details
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              Store name
              <input
                required
                maxLength={80}
                value={settings.profile.name}
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    profile: { ...settings.profile, name: event.target.value },
                  })
                }
                className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
              />
            </label>
            <label className="text-sm">
              Support email
              <input
                type="email"
                maxLength={320}
                value={settings.profile.supportEmail}
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    profile: { ...settings.profile, supportEmail: event.target.value },
                  })
                }
                className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
              />
            </label>
            <label className="text-sm sm:col-span-2">
              WhatsApp number
              <input
                type="tel"
                maxLength={32}
                value={settings.profile.whatsappNumber}
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    profile: { ...settings.profile, whatsappNumber: event.target.value },
                  })
                }
                className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
              />
            </label>
            <label className="text-sm sm:col-span-2">
              Logo image URL
              <input
                type="url"
                maxLength={500}
                value={settings.profile.logoUrl}
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    profile: { ...settings.profile, logoUrl: event.target.value },
                  })
                }
                className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3 font-mono text-xs"
              />
            </label>
            <label className="text-sm sm:col-span-2">
              Choose a supplied logo
              <select
                value={
                  settings.profile.logoUrl ===
                  "/brand/swag-district-logo.webp"
                    ? settings.profile.logoUrl
                    : ""
                }
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    profile: {
                      ...settings.profile,
                      logoUrl: event.target.value,
                    },
                  })
                }
                className="mt-2 min-h-11 w-full border border-ink/25 bg-paper px-3"
              >
                <option value="">Select a logo image</option>
                <option value="/brand/swag-district-logo.webp">
                  SWAG District logo
                </option>
              </select>
            </label>
            <label className="text-sm sm:col-span-2">
              Upload a logo image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={isUploading}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadLogo(file);
                  event.currentTarget.value = "";
                }}
                className="mt-2 block w-full text-sm file:mr-4 file:min-h-10 file:border-0 file:bg-ink file:px-4 file:text-paper"
              />
            </label>
            <label className="text-sm sm:col-span-2">
              Brand story
              <textarea
                rows={4}
                maxLength={3000}
                value={settings.profile.brandStory}
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    profile: { ...settings.profile, brandStory: event.target.value },
                  })
                }
                className="mt-2 w-full border border-ink/25 bg-transparent px-3 py-2"
              />
            </label>
          </div>
        </section>

        <section>
          <h2 className="border-b border-ink/25 pb-3 font-display text-2xl font-bold uppercase">
            Delivery fees
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              Lagos fee in NGN
              <input
                required
                type="number"
                min="0"
                step="1"
                value={settings.deliveryFees.lagosNgn}
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    deliveryFees: {
                      ...settings.deliveryFees,
                      lagosNgn: Number(event.target.value),
                    },
                  })
                }
                className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3 font-mono"
              />
            </label>
            <label className="text-sm">
              Other states fee in NGN
              <input
                required
                type="number"
                min="0"
                step="1"
                value={settings.deliveryFees.otherNgn}
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    deliveryFees: {
                      ...settings.deliveryFees,
                      otherNgn: Number(event.target.value),
                    },
                  })
                }
                className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3 font-mono"
              />
            </label>
          </div>
          <label className="mt-4 flex items-start gap-3 text-sm leading-6">
            <input
              type="checkbox"
              checked={settings.deliveryFees.approved}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  deliveryFees: {
                    ...settings.deliveryFees,
                    approved: event.target.checked,
                  },
                })
              }
              className="mt-1 size-4 accent-ink"
            />
            I confirm these delivery rates are approved for checkout.
          </label>
        </section>

        <section className="space-y-4">
          <h2 className="border-b border-ink/25 pb-3 font-display text-2xl font-bold uppercase">
            Customer policies
          </h2>
          <label className="block text-sm">
            Shipping and returns policy
            <textarea
              rows={7}
              maxLength={20_000}
              value={settings.policies.shippingReturns}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  policies: { ...settings.policies, shippingReturns: event.target.value },
                })
              }
              className="mt-2 w-full border border-ink/25 bg-transparent px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            Privacy notice
            <textarea
              rows={7}
              maxLength={20_000}
              value={settings.policies.privacy}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  policies: { ...settings.policies, privacy: event.target.value },
                })
              }
              className="mt-2 w-full border border-ink/25 bg-transparent px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            Terms of sale
            <textarea
              rows={7}
              maxLength={20_000}
              value={settings.policies.terms}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  policies: { ...settings.policies, terms: event.target.value },
                })
              }
              className="mt-2 w-full border border-ink/25 bg-transparent px-3 py-2"
            />
          </label>
          <label className="flex items-start gap-3 text-sm leading-6">
            <input
              type="checkbox"
              checked={settings.policies.approved}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  policies: { ...settings.policies, approved: event.target.checked },
                })
              }
              className="mt-1 size-4 accent-ink"
            />
            I confirm these policy documents have been approved for publication.
          </label>
        </section>

        <div className="border-t border-ink/25 pt-5">
          <p className="mb-4 text-sm text-ink/65">
            Checkout opens only after delivery fees and all policy documents are approved.
            Provider credentials must be configured as deployment secrets, never here.
          </p>
          <button
            type="submit"
            disabled={isSaving || isUploading}
            className="min-h-12 bg-ink px-6 text-sm font-semibold text-paper disabled:opacity-60"
          >
            {isSaving ? "Saving settings..." : "Save store settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
