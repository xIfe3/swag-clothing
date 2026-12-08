"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { GarmentSize, Product } from "@/features/catalog/types";
import { useStore } from "@/components/providers/store-provider";
import { formatNaira } from "@/shared/lib/format-naira";
import { useClientHydrated } from "@/shared/lib/use-client-hydrated";

const sizes: readonly GarmentSize[] = ["XS", "S", "M", "L", "XL", "XXL"];

export function ProductCard({
  product,
  layout = "grid",
}: {
  product: Product;
  layout?: "grid" | "lookbook";
}) {
  const [selectedSize, setSelectedSize] = useState<GarmentSize | "">("");
  const [message, setMessage] = useState("");
  const { addToCart, openCart, isWishlisted, toggleWishlist } = useStore();
  const isClientHydrated = useClientHydrated();
  const isSaved = isClientHydrated && isWishlisted(product.id);
  const availableSizes = sizes.filter(
    (size) => (product.stockBySize[size] ?? 0) > 0,
  );
  const soldOut = availableSizes.length === 0;

  function handleQuickAdd() {
    setMessage("");
    if (!selectedSize) {
      setMessage("Choose a size first.");
      return;
    }
    const result = addToCart(product, selectedSize);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    openCart();
  }

  return (
    <article
      className={`group min-w-0 ${
        layout === "lookbook"
          ? "grid items-center gap-5 md:grid-cols-[1.2fr_0.8fr] md:gap-8"
          : ""
      }`}
    >
      <div
        className={`relative overflow-hidden bg-surface ${
          layout === "lookbook" ? "aspect-[4/3]" : "aspect-[4/5]"
        }`}
      >
        <Link
          href={`/product/${product.slug}`}
          aria-label={`View ${product.name}`}
          className="absolute inset-0"
        >
          {product.imageUrls[0] && (
            <Image
              src={product.imageUrls[0]}
              alt={`${product.name}, front view`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              unoptimized
              className="object-cover transition-opacity duration-300 group-hover:opacity-0 group-focus-within:opacity-0"
            />
          )}
          {product.imageUrls[1] && (
            <Image
              src={product.imageUrls[1]}
              alt={`${product.name}, alternate view`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              unoptimized
              className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100"
            />
          )}
        </Link>
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isSaved
            ? `Remove ${product.name} from wishlist`
            : `Add ${product.name} to wishlist`}
          aria-pressed={isSaved}
          className="absolute right-3 top-3 z-10 grid size-11 place-items-center border border-ink/40 bg-surface text-ink transition-colors hover:border-accent hover:bg-accent hover:text-[#111311]"
        >
          <span className="text-[9px] font-semibold uppercase tracking-wide">
            {isSaved ? "Saved" : "Save"}
          </span>
        </button>
        {soldOut && (
          <span className="absolute bottom-3 left-3 border border-ink/30 bg-surface px-3 py-2 font-mono text-xs uppercase">
            Sold out
          </span>
        )}
      </div>

      <div className={layout === "lookbook" ? "pt-3 md:pt-0" : ""}>
        <div className="grid grid-cols-[1fr_auto] gap-2 pt-3">
          <div className="min-w-0">
            <Link
              href={`/product/${product.slug}`}
              className="font-display text-lg font-bold uppercase leading-tight underline-offset-4 hover:text-accent hover:underline"
            >
              {product.name}
            </Link>
            <p className="mt-1 font-mono text-sm">
              {formatNaira(product.priceKobo)}
            </p>
          </div>
          <span className="font-mono text-[10px] text-ink/55">
            {product.sku}
          </span>
        </div>

        <div className="mt-3 space-y-2">
          <fieldset className="min-w-0">
            <legend className="sr-only">Choose size for {product.name}</legend>
            <div className="grid grid-cols-6 gap-1">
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
                    className="min-h-11 min-w-0 border border-ink/25 px-0 font-mono text-[10px] transition-colors aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-[#111311] hover:border-accent disabled:cursor-not-allowed disabled:line-through disabled:opacity-40"
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={soldOut}
            className="min-h-11 w-full border border-accent bg-surface px-3 text-xs font-semibold uppercase tracking-[0.08em] text-accent transition-colors hover:bg-accent hover:text-[#111311] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {soldOut ? "Unavailable" : "Quick add"}
          </button>
        </div>
        {message && (
          <p
            role="status"
            className="mt-2 border-l-2 border-accent pl-2 text-xs text-ink"
          >
            {message}
          </p>
        )}
      </div>
    </article>
  );
}
