"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { AdminFieldTips } from "@/components/admin/admin-field-tips";
import { productImageAssets } from "@/features/catalog/data/product-image-assets";
import type { MarketingBanner } from "@/shared/types/marketing-banner";

type BannerForm = {
  id: string;
  title: string;
  body: string;
  imageUrl: string;
  linkUrl: string;
  linkLabel: string;
  status: "draft" | "published";
  startsAt: string;
  endsAt: string;
};

const emptyForm = (): BannerForm => ({
  id: "",
  title: "",
  body: "",
  imageUrl: "",
  linkUrl: "/shop",
  linkLabel: "Shop now",
  status: "draft",
  startsAt: "",
  endsAt: "",
});

const bannerFieldTips = [
  { fieldId: "banner-headline", label: "Headline", description: "The main message customers see on the promotion." },
  { fieldId: "banner-copy", label: "Supporting copy", description: "A short explanation that sits beneath the headline." },
  { fieldId: "banner-image", label: "Banner image", description: "The promotional image displayed beside or behind the banner copy." },
  { fieldId: "banner-destination", label: "Destination", description: "The page customers open when they select the banner." },
  { fieldId: "banner-link-label", label: "Button label", description: "The action text shown on the banner link." },
  { fieldId: "banner-status", label: "Publish status", description: "Drafts stay hidden. Published banners can appear on the storefront." },
  { fieldId: "banner-start-time", label: "Start time", description: "Optional date and time when the promotion may begin appearing." },
  { fieldId: "banner-end-time", label: "End time", description: "Optional date and time when the promotion should stop appearing." },
] as const;

function readError(body: unknown, fallback: string) {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

function toLocalDateTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export function AdminBanners() {
  const [banners, setBanners] = useState<MarketingBanner[]>([]);
  const [form, setForm] = useState<BannerForm>(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedImageAsset, setSelectedImageAsset] = useState("");

  async function loadBanners() {
    const response = await fetch("/api/admin/banners", { cache: "no-store" });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new Error(readError(result, "Banners could not be loaded."));
    if (
      typeof result !== "object" ||
      result === null ||
      !("banners" in result) ||
      !Array.isArray(result.banners)
    ) {
      throw new Error("Banner service returned invalid data.");
    }
    return result.banners as MarketingBanner[];
  }

  useEffect(() => {
    let active = true;
    loadBanners()
      .then((items) => {
        if (active) setBanners(items);
      })
      .catch((issue: unknown) => {
        if (active) setError(issue instanceof Error ? issue.message : "Banners could not be loaded.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function editBanner(banner: MarketingBanner) {
    setError("");
    setMessage("");
    setForm({
      id: banner.id,
      title: banner.title,
      body: banner.body,
      imageUrl: banner.imageUrl,
      linkUrl: banner.linkUrl,
      linkLabel: banner.linkLabel,
      status: banner.status,
      startsAt: toLocalDateTime(banner.startsAt),
      endsAt: toLocalDateTime(banner.endsAt),
    });
    setSelectedImageAsset("");
  }

  async function uploadImage(file: File) {
    setError("");
    setMessage("");
    setIsUploading(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/admin/images", { method: "POST", body });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Image upload failed."));
      if (
        typeof result !== "object" ||
        result === null ||
        !("url" in result) ||
        typeof result.url !== "string"
      ) {
        throw new Error("Image service returned an invalid URL.");
      }
      setForm((current) => ({ ...current, imageUrl: result.url as string }));
      setMessage("Banner image uploaded to your store.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Image upload failed.");
    } finally {
      setIsUploading(false);
    }
  }

  async function saveBanner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSaving(true);
    try {
      const payload = {
        ...form,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      };
      const response = await fetch(
        form.id ? `/api/admin/banners/${encodeURIComponent(form.id)}` : "/api/admin/banners",
        {
          method: form.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Banner could not be saved."));
      setBanners(await loadBanners());
      setForm(emptyForm());
      setMessage(form.status === "published" ? "Banner published." : "Banner saved as a draft.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Banner could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteBanner(banner: MarketingBanner) {
    if (!window.confirm(`Delete the "${banner.title}" banner?`)) return;
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/banners/${encodeURIComponent(banner.id)}`, {
        method: "DELETE",
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Banner could not be deleted."));
      setBanners(await loadBanners());
      if (form.id === banner.id) setForm(emptyForm());
      setMessage("Banner deleted.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Banner could not be deleted.");
    }
  }

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-display text-4xl font-black uppercase">Marketing banners</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink/70">
          Publish image-led promotions to the storefront. Scheduled banners appear only during their selected dates.
        </p>
      </header>
      {error && <p role="alert" className="mb-5 border-l-2 border-accent pl-3 text-sm">{error}</p>}
      {message && <p role="status" className="mb-5 border-l-2 border-ink pl-3 text-sm">{message}</p>}

      <section className="mb-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold uppercase">
            {form.id ? "Edit banner" : "Create banner"}
          </h2>
          <AdminFieldTips
            title="Banner fields"
            description="See what each setting controls, and preview the banner as customers will see it."
            entries={bannerFieldTips}
            preview={
              <article className="relative flex min-h-56 max-w-xl items-end overflow-hidden bg-ink text-paper">
                {form.imageUrl && (
                  <Image
                    src={form.imageUrl}
                    alt=""
                    fill
                    unoptimized
                    className="object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-ink/55" />
                <div className="relative z-[1] max-w-lg p-5 sm:p-7">
                  <h3 className="font-display text-3xl font-bold uppercase">
                    {form.title || "Banner headline"}
                  </h3>
                  {form.body && (
                    <p className="mt-2 max-w-prose text-sm text-paper/90">
                      {form.body}
                    </p>
                  )}
                  <span className="mt-4 inline-flex min-h-10 items-center bg-accent px-4 text-sm font-semibold text-paper">
                    {form.linkLabel || "Shop now"}
                  </span>
                </div>
              </article>
            }
          />
        </div>
        <form onSubmit={saveBanner} className="grid max-w-4xl gap-4 sm:grid-cols-2">
          <label className="text-sm sm:col-span-2">
            Headline
            <input
              required
              maxLength={120}
              data-admin-field="banner-headline"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
            />
          </label>
          <label className="text-sm sm:col-span-2">
            Supporting copy
            <textarea
              rows={3}
              maxLength={500}
              data-admin-field="banner-copy"
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
              className="mt-2 w-full border border-ink/25 bg-transparent px-3 py-2"
            />
          </label>
          <label className="text-sm sm:col-span-2">
            Banner image URL
            <input
              type="url"
              maxLength={500}
              data-admin-field="banner-image"
              value={form.imageUrl}
              onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3 font-mono text-xs"
            />
          </label>
          <label className="text-sm sm:col-span-2">
            Select a supplied image
            <select
              value={selectedImageAsset}
              onChange={(event) => {
                const url = event.target.value;
                setSelectedImageAsset("");
                if (!url) return;
                setForm((current) => ({ ...current, imageUrl: url }));
                setError("");
                setMessage("Supplied image selected for the banner.");
              }}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-paper px-3"
            >
              <option value="">Choose an image</option>
              {productImageAssets.map((asset) => (
                <option key={asset.url} value={asset.url}>
                  {asset.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm sm:col-span-2">
            Upload a banner image
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={isUploading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadImage(file);
                event.currentTarget.value = "";
              }}
              className="mt-2 block w-full text-sm file:mr-4 file:min-h-10 file:border-0 file:bg-ink file:px-4 file:text-paper"
            />
          </label>
          {form.imageUrl && (
            <div className="relative aspect-[2/1] border border-ink/15 sm:col-span-2">
              <Image src={form.imageUrl} alt="Banner image preview" fill unoptimized className="object-cover" />
            </div>
          )}
          <label className="text-sm">
            Destination URL
            <input
              required
              maxLength={500}
              data-admin-field="banner-destination"
              value={form.linkUrl}
              onChange={(event) => setForm({ ...form, linkUrl: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
            />
          </label>
          <label className="text-sm">
            Link label
            <input
              required
              maxLength={60}
              data-admin-field="banner-link-label"
              value={form.linkLabel}
              onChange={(event) => setForm({ ...form, linkLabel: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
            />
          </label>
          <label className="text-sm">
            Publish status
            <select
              data-admin-field="banner-status"
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value as BannerForm["status"] })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-paper px-3"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </label>
          <label className="text-sm">
            Start time (optional)
            <input
              type="datetime-local"
              data-admin-field="banner-start-time"
              value={form.startsAt}
              onChange={(event) => setForm({ ...form, startsAt: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
            />
          </label>
          <label className="text-sm">
            End time (optional)
            <input
              type="datetime-local"
              data-admin-field="banner-end-time"
              value={form.endsAt}
              onChange={(event) => setForm({ ...form, endsAt: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
            />
          </label>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="submit" disabled={isSaving || isUploading} className="min-h-11 bg-ink px-5 text-sm font-semibold text-paper disabled:opacity-50">
              {isSaving ? "Saving..." : form.id ? "Save banner" : "Create banner"}
            </button>
            {form.id && (
              <button type="button" onClick={() => setForm(emptyForm())} className="min-h-11 px-4 text-sm underline underline-offset-4">
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section>
        <h2 className="mb-4 font-display text-2xl font-bold uppercase">Saved banners</h2>
        {isLoading ? (
          <p role="status">Loading banners...</p>
        ) : banners.length === 0 ? (
          <p className="border-y border-ink/20 py-6 text-sm text-ink/65">No banners yet. Create a draft or publish a promotion above.</p>
        ) : (
          <ul className="border-y border-ink/20">
            {banners.map((banner) => (
              <li key={banner.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/15 py-4 last:border-b-0">
                <div>
                  <p className="font-semibold">{banner.title}</p>
                  <p className="mt-1 text-xs capitalize text-ink/65">{banner.status}</p>
                </div>
                <div className="flex gap-4">
                  <button type="button" onClick={() => editBanner(banner)} className="min-h-10 text-sm underline underline-offset-4">Edit</button>
                  <button type="button" onClick={() => void deleteBanner(banner)} className="min-h-10 text-sm underline underline-offset-4">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
