"use client";

import Link from "next/link";
import { useState } from "react";
import { ProductGrid } from "@/components/catalog/product-grid";
import { ProductImageGallery } from "@/features/catalog/components/product-image-gallery";
import { useStore } from "@/components/providers/store-provider";
import type { GarmentSize, Product } from "@/features/catalog/types";
import { formatNaira } from "@/shared/lib/format-naira";
import { useClientHydrated } from "@/shared/lib/use-client-hydrated";

const sizes: readonly GarmentSize[] = ["XS", "S", "M", "L", "XL", "XXL"];

export function ProductDetail({
  product,
  products,
}: {
  product: Product;
  products: readonly Product[];
}) {
  const [selectedSize, setSelectedSize] = useState<GarmentSize | "">("");
  const [message, setMessage] = useState("");
  const {
    addToCart,
    openCart,
    isWishlisted,
    toggleWishlist,
  } = useStore();
  const isClientHydrated = useClientHydrated();
  const isSaved = isClientHydrated && isWishlisted(product.id);
  const selectedStock = selectedSize
    ? (product.stockBySize[selectedSize] ?? 0)
    : null;
  const isSoldOut = !sizes.some((size) => (product.stockBySize[size] ?? 0) > 0);

  function addSelectedSize() {
    setMessage("");
    if (!selectedSize) {
      setMessage("Select a size before adding this piece to your bag.");
      return;
    }

    const result = addToCart(product, selectedSize);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    openCart();
  }

  const completeTheFit = products
    .filter((item) => item.id !== product.id)
    .slice(0, 3);

  return (
    <div className="pb-20 md:pb-0">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
        <nav aria-label="Breadcrumb" className="font-mono text-xs text-ink/65">
          <Link href="/shop" className="underline underline-offset-4">
            Shop
          </Link>
          <span aria-hidden="true"> / </span>
          <span>{product.category}</span>
        </nav>

        <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)] md:gap-8 lg:gap-14">
          <ProductImageGallery
            name={product.name}
            images={product.imageUrls}
          />

          <aside className="border border-ink/20 bg-surface p-5 md:sticky md:top-24 md:self-start lg:p-7">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
              DROP {String(product.dropNumber).padStart(3, "0")} /{" "}
              {product.dropName}
            </p>
            <div className="mt-3 flex items-start justify-between gap-4">
              <h1 className="font-sans text-3xl font-bold uppercase leading-[1.05] tracking-[-0.035em] md:text-2xl lg:text-3xl xl:text-5xl">
                {product.name}
              </h1>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-pressed={isSaved}
                aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
                className="grid h-11 w-14 shrink-0 place-items-center border border-ink/30 font-sans text-[11px] font-semibold uppercase tracking-wide text-accent hover:bg-accent hover:text-[#111311]"
              >
                <span>
                  {isSaved ? "Saved" : "Save"}
                </span>
              </button>
            </div>
            <p className="mt-4 font-mono text-xl text-accent">
              {formatNaira(product.priceKobo)}
            </p>
            <p className="mt-5 max-w-xl text-sm leading-6 text-ink/75">
              {product.description}
            </p>

            <section className="mt-8 border-y border-ink/20 py-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Choose a size</h2>
                <a
                  href="#size-guide"
                  className="text-xs underline underline-offset-4"
                >
                  Size guide
                </a>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {sizes.map((size) => {
                  const stock = product.stockBySize[size] ?? 0;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={stock === 0}
                      aria-pressed={selectedSize === size}
                      aria-label={`${size}${stock === 0 ? ", sold out" : `, ${stock} available`}`}
                      onClick={() => {
                        setSelectedSize(size);
                        setMessage("");
                      }}
                      className="min-h-12 border border-ink/25 font-sans text-sm font-semibold text-ink transition-colors aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-[#111311] disabled:cursor-not-allowed disabled:border-ink/20 disabled:bg-ink/5 disabled:text-ink/60 disabled:line-through"
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 min-h-5 text-xs text-ink/70" aria-live="polite">
                {selectedSize && selectedStock !== null
                  ? selectedStock > 0
                    ? `${selectedStock} available in size ${selectedSize}`
                    : `Size ${selectedSize} is sold out`
                  : "Stock is shown for each size"}
              </p>
              {message && (
                <p
                  role="alert"
                  className="mt-2 border-l-2 border-accent pl-2 text-sm"
                >
                  {message}
                </p>
              )}
              <button
                type="button"
                onClick={addSelectedSize}
                disabled={isSoldOut}
                className="mt-4 hidden min-h-12 w-full items-center justify-center whitespace-nowrap border border-accent bg-accent px-5 font-sans text-sm font-bold uppercase tracking-[0.06em] text-[#111311] transition-colors hover:bg-transparent hover:text-accent disabled:cursor-not-allowed disabled:border-ink/20 disabled:bg-ink/20 disabled:text-ink/75 disabled:opacity-100 md:inline-flex"
              >
                {isSoldOut ? "Sold out" : "Add to bag"}
              </button>
            </section>

            <div className="mt-6 space-y-3">
              <p className="text-sm leading-6">{product.fit}</p>
              <p className="text-sm leading-6">{product.material}</p>
              <p className="text-sm leading-6">
                Shipping is calculated by destination at checkout.
              </p>
            </div>

            <details className="mt-7 border-t border-ink/20 py-4">
              <summary
                id="size-guide"
                className="cursor-pointer font-semibold text-sm"
              >
                Size guide
              </summary>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <caption className="mb-2 text-left text-ink/65">
                    Sample body measurements in centimetres
                  </caption>
                  <thead>
                    <tr className="border-b border-ink/20 font-mono">
                      <th scope="col" className="py-2 pr-3">
                        Size
                      </th>
                      <th scope="col" className="py-2 pr-3">
                        Chest
                      </th>
                      <th scope="col" className="py-2">
                        Length
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["XS", "84-91", "65-67"],
                      ["S", "92-98", "68-71"],
                      ["M", "99-105", "72-75"],
                      ["L", "106-112", "76-79"],
                      ["XL", "113-119", "80-83"],
                      ["XXL", "120-126", "84-87"],
                    ].map(([size, chest, length]) => (
                      <tr key={size} className="border-b border-ink/10">
                        <th scope="row" className="py-2 pr-3 font-medium">
                          {size}
                        </th>
                        <td className="py-2 pr-3 font-mono">{chest}</td>
                        <td className="py-2 font-mono">{length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 text-xs leading-5 text-ink/65">
                  Sample measurements only. Confirm the production size chart before launch.
                </p>
              </div>
            </details>

            <div className="mt-6 border-t border-ink/20 py-4 font-mono text-xs">
              <p>SKU: {product.sku}</p>
              <p className="mt-2">DROP: {String(product.dropNumber).padStart(3, "0")}</p>
            </div>
          </aside>
        </div>
      </div>

      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
        <div className="mb-6 flex items-end justify-between border-b border-ink/20 pb-4">
          <h2 className="font-sans text-2xl font-bold uppercase tracking-tight sm:text-3xl">
            Complete the fit
          </h2>
          <Link href="/shop" className="text-sm underline underline-offset-4">
            Shop all
          </Link>
        </div>
        <ProductGrid products={completeTheFit} />
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-accent/50 bg-surface px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium">{product.name}</p>
          <p className="font-mono text-xs">{formatNaira(product.priceKobo)}</p>
        </div>
        <button
          type="button"
          onClick={addSelectedSize}
          disabled={isSoldOut}
          className="min-h-11 min-w-36 shrink-0 whitespace-nowrap border border-accent bg-accent px-5 font-sans text-sm font-bold uppercase tracking-[0.06em] text-[#111311] disabled:cursor-not-allowed disabled:border-ink/20 disabled:bg-ink/20 disabled:text-ink/75 disabled:opacity-100"
        >
          {isSoldOut ? "Sold out" : "Add to bag"}
        </button>
      </div>
    </div>
  );
}
