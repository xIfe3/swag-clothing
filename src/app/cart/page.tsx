"use client";

import Image from "next/image";
import Link from "next/link";
import { CartQuantityControl } from "@/components/cart/cart-quantity-control";
import { PageHeading } from "@/components/ui/page-heading";
import { useStore } from "@/components/providers/store-provider";
import type { CartLine } from "@/shared/types/commerce";
import { formatNaira } from "@/shared/lib/format-naira";
import { toKobo } from "@/shared/types/money";
import { useClientHydrated } from "@/shared/lib/use-client-hydrated";

function CartItem({ line }: { line: CartLine }) {
  const { removeFromCart, updateCartQuantity } = useStore();

  return (
    <li className="grid grid-cols-[80px_minmax(0,1fr)] gap-3 border-b border-ink/15 py-5 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:gap-4">
      <Link
        href={`/product/${line.slug}`}
        className="relative aspect-[3/4] bg-ink/5"
      >
        {line.imageUrl && (
          <Image
            src={line.imageUrl}
            alt={line.name}
            fill
            sizes="120px"
            unoptimized
            className="object-cover"
          />
        )}
      </Link>
      <div className="min-w-0">
        <Link
          href={`/product/${line.slug}`}
          className="font-sans font-medium underline-offset-4 hover:underline"
        >
          {line.name}
        </Link>
        <p className="mt-1 font-mono text-xs text-ink/65">
          {line.sku} / SIZE {line.size}
        </p>
        <p className="mt-3 font-mono text-sm">
          {formatNaira(line.priceKobo)}
        </p>
        <p className="mt-3 font-mono text-sm sm:hidden">
          {formatNaira(toKobo(line.priceKobo * line.quantity))}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <CartQuantityControl
            name={line.name}
            size={line.size}
            quantity={line.quantity}
            max={line.availableQuantity}
            onChange={(quantity) =>
              updateCartQuantity(line.productId, line.size, quantity)
            }
          />
          <button
            type="button"
            onClick={() => removeFromCart(line.productId, line.size)}
            className="min-h-10 font-sans text-sm underline underline-offset-4"
          >
            Remove
          </button>
        </div>
      </div>
      <p className="hidden font-mono text-sm sm:block">
        {formatNaira(toKobo(line.priceKobo * line.quantity))}
      </p>
    </li>
  );
}

export default function CartPage() {
  const isClientHydrated = useClientHydrated();
  const { cartItems, cartSubtotal, cartError, isCartReady } = useStore();

  return (
    <>
      <PageHeading label="YOUR ORDER" title="Your bag" />
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        {isClientHydrated && cartError && (
          <p
            role="alert"
            className="mb-6 border-l-2 border-accent pl-3 text-sm"
          >
            {cartError}
          </p>
        )}
        {!isClientHydrated || !isCartReady ? (
          <p role="status" className="py-12 text-sm">
            Loading your bag...
          </p>
        ) : cartItems.length === 0 ? (
          <div className="border-y border-ink/20 py-12">
            <h2 className="font-display text-3xl font-bold uppercase">
              Your bag is empty
            </h2>
            <p className="mt-2 text-sm text-ink/70">
              The current drop is waiting when you are.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex min-h-12 items-center bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink"
            >
              Shop the drop
            </Link>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-16">
            <section aria-label="Items in your bag">
              <ul>
                {cartItems.map((line) => (
                  <CartItem
                    key={`${line.productId}-${line.size}`}
                    line={line}
                  />
                ))}
              </ul>
            </section>

            <aside className="h-fit border-t border-ink/20 pt-5 lg:sticky lg:top-8">
              <h2 className="font-display text-2xl font-bold uppercase">
                Order summary
              </h2>
              <div className="mt-5 flex justify-between font-mono text-sm">
                <span>Subtotal</span>
                <span>{formatNaira(cartSubtotal)}</span>
              </div>
              <p className="mt-3 text-xs leading-5 text-ink/65">
                Delivery is calculated by state at checkout.
              </p>
              <Link
                href="/checkout"
                className="mt-6 flex min-h-12 items-center justify-center bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink"
              >
                Continue to checkout
              </Link>
              <Link
                href="/shop"
                className="mt-4 flex min-h-11 items-center justify-center text-sm underline underline-offset-4"
              >
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
