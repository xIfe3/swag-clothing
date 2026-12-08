"use client";

import Image from "next/image";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminFieldTips } from "@/components/admin/admin-field-tips";
import type { GarmentSize, Product } from "@/features/catalog/types";
import { productImageAssets } from "@/features/catalog/data/product-image-assets";
import { formatNaira } from "@/shared/lib/format-naira";
import { toKobo } from "@/shared/types/money";

type AdminProduct = Product & { active: boolean; updatedAt: string };
type ProductForm = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  dropNumber: string;
  dropName: string;
  category: string;
  priceNgn: string;
  description: string;
  fit: string;
  material: string;
  imageUrls: string;
  stock: Record<GarmentSize, string>;
  active: boolean;
  showInHomeOrbit: boolean;
  showInHomeArrivals: boolean;
};

const sizes: readonly GarmentSize[] = ["XS", "S", "M", "L", "XL", "XXL"];
const productFieldTips = [
  { fieldId: "product-name", label: "Product name", description: "The name shown in the shop, search results, and order details." },
  { fieldId: "product-slug", label: "Product URL", description: "The readable address used for this product page. Lowercase words are separated by hyphens." },
  { fieldId: "product-sku", label: "SKU", description: "Your internal stock code. It appears on product records and order items." },
  { fieldId: "product-price", label: "Price", description: "Enter the customer-facing price in naira. The store converts it to kobo for payment." },
  { fieldId: "product-drop-number", label: "Drop number", description: "The numbered collection this item belongs to, such as Drop 001." },
  { fieldId: "product-drop-name", label: "Drop name", description: "The collection name displayed with the item." },
  { fieldId: "product-category", label: "Category", description: "Used by shop filters to group similar products." },
  { fieldId: "product-fit", label: "Fit", description: "Sizing and shape notes shown in the garment details." },
  { fieldId: "product-material", label: "Material", description: "Fabric information shown on the product page." },
  { fieldId: "product-description", label: "Description", description: "The product details customers read before adding it to their bag." },
  { fieldId: "product-home-placement", label: "Homepage placement", description: "Choose whether this item appears in the homepage cube or New Arrivals." },
  { fieldId: "product-stock", label: "Stock by size", description: "Available units for each size. A size with zero units appears as sold out." },
  { fieldId: "product-images", label: "Product gallery", description: "Add product image URLs one per line, upload a new image, or select a supplied product concept." },
] as const;

const emptyForm = (): ProductForm => ({
  id: "",
  slug: "",
  name: "",
  sku: "",
  dropNumber: "1",
  dropName: "",
  category: "",
  priceNgn: "",
  description: "",
  fit: "",
  material: "",
  imageUrls: "",
  stock: { XS: "0", S: "0", M: "0", L: "0", XL: "0", XXL: "0" },
  active: true,
  showInHomeOrbit: false,
  showInHomeArrivals: false,
});

function readError(body: unknown, fallback: string) {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

export function AdminProducts() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedImageAsset, setSelectedImageAsset] = useState("");
  const previewImage = form.imageUrls.split("\n").map((url) => url.trim()).find(Boolean);
  const parsedPreviewPrice = Number(form.priceNgn);
  const parsedPreviewKobo = Math.round(parsedPreviewPrice * 100);
  const previewPrice =
    form.priceNgn.trim() &&
    Number.isFinite(parsedPreviewPrice) &&
    Number.isSafeInteger(parsedPreviewKobo) &&
    parsedPreviewKobo >= 0
      ? formatNaira(toKobo(parsedPreviewKobo))
      : "Set a price in the form";

  const loadProducts = useCallback(async () => {
    const response = await fetch("/api/admin/products", { cache: "no-store" });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new Error(readError(result, "Products could not be loaded."));
    if (
      typeof result !== "object" ||
      result === null ||
      !("products" in result) ||
      !Array.isArray(result.products)
    ) {
      throw new Error("The product service returned invalid data.");
    }
    return result.products as AdminProduct[];
  }, []);

  useEffect(() => {
    let active = true;
    async function refreshProducts() {
      try {
        const nextProducts = await loadProducts();
        if (active) setProducts(nextProducts);
      } catch (issue) {
        if (active) setError(issue instanceof Error ? issue.message : "Products could not be loaded.");
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void refreshProducts();
    return () => {
      active = false;
    };
  }, [loadProducts]);

  function editProduct(product: AdminProduct) {
    setError("");
    setMessage("");
    setForm({
      id: product.id,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      dropNumber: String(product.dropNumber),
      dropName: product.dropName,
      category: product.category,
      priceNgn: (product.priceKobo / 100).toFixed(2),
      description: product.description,
      fit: product.fit,
      material: product.material,
      imageUrls: product.imageUrls.join("\n"),
      stock: Object.fromEntries(
        sizes.map((size) => [size, String(product.stockBySize[size] ?? 0)]),
      ) as Record<GarmentSize, string>,
      active: product.active,
      showInHomeOrbit: product.showInHomeOrbit,
      showInHomeArrivals: product.showInHomeArrivals,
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
      const response = await fetch("/api/admin/images", {
        method: "POST",
        body,
      });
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
      setForm((current) => ({
        ...current,
        imageUrls: [...current.imageUrls.split("\n").filter(Boolean), result.url].join("\n"),
      }));
      setMessage("Image uploaded to your store.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Image upload failed.");
    } finally {
      setIsUploading(false);
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const price = Number(form.priceNgn);
    const priceInKobo = Math.round(price * 100);
    const stockBySize = Object.fromEntries(
      sizes.map((size) => [size, Number(form.stock[size])]),
    ) as Record<GarmentSize, number>;
    const imageUrls = form.imageUrls
      .split("\n")
      .map((url) => url.trim())
      .filter(Boolean);
    if (
      !Number.isSafeInteger(priceInKobo) ||
      priceInKobo < 0 ||
      !Number.isSafeInteger(Number(form.dropNumber)) ||
      Object.values(stockBySize).some(
        (quantity) => !Number.isSafeInteger(quantity) || quantity < 0,
      )
    ) {
      setError("Enter a valid price, drop number, and whole-number stock for each size.");
      return;
    }

    setIsSaving(true);
    try {
      const product = {
        id: form.id || crypto.randomUUID(),
        slug: form.slug,
        name: form.name,
        sku: form.sku,
        dropNumber: Number(form.dropNumber),
        dropName: form.dropName,
        category: form.category,
        priceKobo: priceInKobo,
        description: form.description,
        fit: form.fit,
        material: form.material,
        imageUrls,
        stockBySize,
        active: form.active,
        showInHomeOrbit: form.showInHomeOrbit,
        showInHomeArrivals: form.showInHomeArrivals,
      };
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Product could not be saved."));
      setProducts(await loadProducts());
      setForm(emptyForm());
      setMessage("Product saved.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Product could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function archiveProduct(product: AdminProduct) {
    if (!window.confirm(`Archive ${product.name}? It will no longer appear in the shop.`)) {
      return;
    }
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: "DELETE",
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Product could not be archived."));
      setProducts(await loadProducts());
      setMessage("Product archived.");
      if (form.id === product.id) setForm(emptyForm());
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Product could not be archived.");
    }
  }

  function updateName(name: string) {
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    setForm((current) => ({
      ...current,
      name,
      slug: current.slug === "" || current.slug === current.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
        ? slug
        : current.slug,
    }));
  }

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-display text-4xl font-black uppercase">Products and stock</h1>
        <p className="mt-2 text-sm text-ink/70">
          Add products, upload images, update size inventory, or archive a listing.
          Demo prices and stock need approval before launch.
        </p>
      </header>

      {error && <p role="alert" className="mb-5 border-l-2 border-accent pl-3 text-sm">{error}</p>}
      {message && <p role="status" className="mb-5 border-l-2 border-ink pl-3 text-sm">{message}</p>}

      <section className="mb-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold uppercase">
            {form.id ? "Edit product" : "Add a product"}
          </h2>
          <AdminFieldTips
            title="Product fields"
            description="See what each form field controls. Select a field name to jump to it in the editor."
            entries={productFieldTips}
            preview={
              <article className="max-w-sm border border-ink/20 bg-paper">
                <div className="relative aspect-[4/5] bg-ink/5">
                  {previewImage ? (
                    <Image
                      src={previewImage}
                      alt={form.name ? `Preview of ${form.name}` : "Product image preview"}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-ink/60">
                      Add an image to preview the product here.
                    </p>
                  )}
                </div>
                <div className="p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wide text-ink/60">
                    Drop {form.dropNumber || "001"} / {form.category || "Category"}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-bold uppercase">
                    {form.name || "Product name"}
                  </h3>
                  <p className="mt-2 font-mono text-sm">{previewPrice}</p>
                  <p className="mt-3 line-clamp-3 text-sm text-ink/70">
                    {form.description || "The product description will appear here."}
                  </p>
                </div>
              </article>
            }
          />
        </div>
        <form onSubmit={saveProduct} className="grid gap-x-6 gap-y-4 md:grid-cols-2">
          {form.id && (
            <label className="flex items-center gap-3 text-sm md:col-span-2">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm({ ...form, active: event.target.checked })}
                className="size-4 accent-ink"
              />
              Product is visible in the shop
            </label>
          )}
          <label className="text-sm">
            Product name
            <input
              required
              maxLength={160}
              data-admin-field="product-name"
              value={form.name}
              onChange={(event) => updateName(event.target.value)}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
            />
          </label>
          <label className="text-sm">
            Product slug
            <input
              required
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              data-admin-field="product-slug"
              value={form.slug}
              onChange={(event) => setForm({ ...form, slug: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3 font-mono text-sm"
            />
          </label>
          <label className="text-sm">
            SKU
            <input
              required
              maxLength={120}
              data-admin-field="product-sku"
              value={form.sku}
              onChange={(event) => setForm({ ...form, sku: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3 font-mono text-sm"
            />
          </label>
          <label className="text-sm">
            Price in NGN
            <input
              required
              type="number"
              min="0"
              step="0.01"
              data-admin-field="product-price"
              value={form.priceNgn}
              onChange={(event) => setForm({ ...form, priceNgn: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3 font-mono"
            />
          </label>
          <label className="text-sm">
            Drop number
            <input
              required
              type="number"
              min="1"
              step="1"
              data-admin-field="product-drop-number"
              value={form.dropNumber}
              onChange={(event) => setForm({ ...form, dropNumber: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3 font-mono"
            />
          </label>
          <label className="text-sm">
            Drop name
            <input
              required
              maxLength={120}
              data-admin-field="product-drop-name"
              value={form.dropName}
              onChange={(event) => setForm({ ...form, dropName: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
            />
          </label>
          <label className="text-sm">
            Category
            <input
              required
              maxLength={80}
              data-admin-field="product-category"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
            />
          </label>
          <label className="text-sm">
            Fit
            <input
              required
              maxLength={240}
              data-admin-field="product-fit"
              value={form.fit}
              onChange={(event) => setForm({ ...form, fit: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
            />
          </label>
          <label className="text-sm">
            Material
            <input
              required
              maxLength={240}
              data-admin-field="product-material"
              value={form.material}
              onChange={(event) => setForm({ ...form, material: event.target.value })}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
            />
          </label>
          <label className="text-sm md:col-span-2">
            Product description
            <textarea
              required
              maxLength={2000}
              rows={4}
              data-admin-field="product-description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="mt-2 w-full border border-ink/25 bg-transparent px-3 py-2"
            />
          </label>
          <fieldset
            data-admin-field="product-home-placement"
            tabIndex={-1}
            className="border border-ink/20 p-4 md:col-span-2"
          >
            <legend className="px-1 text-sm font-semibold">
              Homepage placement
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.showInHomeOrbit}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      showInHomeOrbit: event.target.checked,
                    }))
                  }
                  className="size-4 accent-ink"
                />
                Include in the rotating cube
              </label>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.showInHomeArrivals}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      showInHomeArrivals: event.target.checked,
                    }))
                  }
                  className="size-4 accent-ink"
                />
                Include in New Arrivals
              </label>
            </div>
            <p className="mt-2 text-xs leading-5 text-ink/65">
              The homepage displays up to four selected products in each
              section, ordered by latest drop and then product name. Active
              products remain available in the shop either way.
            </p>
          </fieldset>
          <fieldset
            data-admin-field="product-stock"
            tabIndex={-1}
            className="md:col-span-2"
          >
            <legend className="text-sm">Stock by size</legend>
            <div className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-6">
              {sizes.map((size) => (
                <label key={size} className="text-xs">
                  {size}
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock[size]}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        stock: { ...form.stock, [size]: event.target.value },
                      })
                    }
                    className="mt-1 min-h-10 w-full border border-ink/25 bg-transparent px-2 font-mono"
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <label className="text-sm md:col-span-2">
            Image URLs, one per line
            <textarea
              required
              rows={3}
              data-admin-field="product-images"
              value={form.imageUrls}
              onChange={(event) => setForm({ ...form, imageUrls: event.target.value })}
              className="mt-2 w-full border border-ink/25 bg-transparent px-3 py-2 font-mono text-xs"
            />
          </label>
          <label className="text-sm md:col-span-2">
            Select a supplied product concept
            <select
              value={selectedImageAsset}
              onChange={(event) => {
                const url = event.target.value;
                setSelectedImageAsset("");
                if (!url) return;
                const currentUrls = form.imageUrls
                  .split("\n")
                  .map((imageUrl) => imageUrl.trim())
                  .filter(Boolean);
                if (currentUrls.includes(url)) {
                  setMessage("That image is already in the product gallery.");
                  return;
                }
                if (currentUrls.length >= 8) {
                  setError("A product can have up to eight images.");
                  return;
                }
                setForm((current) => ({
                  ...current,
                  imageUrls: [...currentUrls, url].join("\n"),
                }));
                setError("");
                setMessage("Supplied product concept added to the gallery.");
              }}
              className="mt-2 min-h-11 w-full border border-ink/25 bg-paper px-3"
            >
              <option value="">Choose an image to add</option>
              {productImageAssets.map((asset) => (
                <option key={asset.url} value={asset.url}>
                  {asset.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm md:col-span-2">
            Upload a product image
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
          <div className="flex flex-wrap gap-3 md:col-span-2">
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="min-h-11 bg-ink px-5 text-sm font-semibold text-paper disabled:opacity-60"
            >
              {isSaving ? "Saving..." : form.id ? "Save changes" : "Create product"}
            </button>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(emptyForm())}
                className="min-h-11 px-4 text-sm underline underline-offset-4"
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section>
        <h2 className="mb-3 font-display text-2xl font-bold uppercase">Catalog</h2>
        {isLoading ? (
          <p role="status">Loading products...</p>
        ) : products.length === 0 ? (
          <p className="border-y border-ink/20 py-6 text-sm text-ink/65">
            No products yet. Add the first approved item above.
          </p>
        ) : (
          <ul>
            {products.map((product) => {
              const quantity = Object.values(product.stockBySize).reduce(
                (total, count) => total + (count ?? 0),
                0,
              );
              return (
                <li
                  key={product.id}
                  className="grid gap-3 border-t border-ink/20 py-4 sm:grid-cols-[64px_1fr_auto] sm:items-center"
                >
                  <div className="relative aspect-[3/4] w-16 bg-ink/5">
                    <Image
                      src={product.imageUrls[0]}
                      alt=""
                      fill
                      unoptimized
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-semibold">{product.name}</p>
                    <p className="mt-1 font-mono text-sm text-ink/70">
                      {product.sku} / {quantity} units /{" "}
                      {product.active ? "Active" : "Archived"}
                      {product.showInHomeOrbit ? " / Home cube" : ""}
                      {product.showInHomeArrivals ? " / New arrivals" : ""}
                    </p>
                    <p className="mt-1 font-mono text-sm">
                      {formatNaira(toKobo(product.priceKobo))}
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => editProduct(product)}
                      className="min-h-10 text-sm underline underline-offset-4"
                    >
                      Edit
                    </button>
                    {product.active && (
                      <button
                        type="button"
                        onClick={() => void archiveProduct(product)}
                        className="min-h-10 text-sm text-accent underline underline-offset-4"
                      >
                        Archive
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
