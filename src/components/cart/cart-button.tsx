"use client";

import { useStore } from "@/components/providers/store-provider";
import { useClientHydrated } from "@/shared/lib/use-client-hydrated";

export function CartButton() {
  const { cartCount, openCart } = useStore();
  const isClientHydrated = useClientHydrated();
  const visibleCartCount = isClientHydrated ? cartCount : 0;

  return (
    <button
      type="button"
      onClick={openCart}
      className="min-h-11 text-sm font-medium underline-offset-4 hover:underline"
      aria-label={`Open bag, ${visibleCartCount} ${visibleCartCount === 1 ? "item" : "items"}`}
    >
      Bag <span className="font-mono text-xs">({visibleCartCount})</span>
    </button>
  );
}
