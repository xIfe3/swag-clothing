"use client";

import Link from "next/link";
import type { Product } from "@/features/catalog/types";
import { ProductGrid } from "@/components/catalog/product-grid";
import { useStore } from "@/components/providers/store-provider";
import { useClientHydrated } from "@/shared/lib/use-client-hydrated";

export function WishlistContent({
  products,
}: {
  products: readonly Product[];
}) {
  const { wishlistIds, wishlistSyncError, retryWishlistSync } = useStore();
  const isClientHydrated = useClientHydrated();
  const wishedProducts = products.filter((product) =>
    wishlistIds.includes(product.id),
  );

  if (!isClientHydrated) {
    return <p role="status">Loading saved pieces...</p>;
  }

  const syncNotice = wishlistSyncError ? (
    <p role="alert" className="mb-5 flex flex-wrap items-center gap-3 border-l-2 border-accent pl-3 text-sm">
      <span>{wishlistSyncError}</span>
      <button type="button" onClick={retryWishlistSync} className="underline underline-offset-4">
        Retry sync
      </button>
    </p>
  ) : null;

  if (wishedProducts.length === 0) {
    return (
      <div>
        {syncNotice}
        <div className="border-y border-ink/20 py-10">
          <h2 className="font-display text-2xl font-bold uppercase">
            Nothing saved yet
          </h2>
          <p className="mt-2 text-sm text-ink/70">
            Save a piece to keep it close while you browse.
          </p>
          <Link
            href="/shop"
            className="mt-5 inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Explore the drop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      {syncNotice}
      <ProductGrid products={wishedProducts} />
    </>
  );
}
