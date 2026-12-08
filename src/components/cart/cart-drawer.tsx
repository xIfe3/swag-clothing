"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { CartQuantityControl } from "@/components/cart/cart-quantity-control";
import { useStore } from "@/components/providers/store-provider";
import { formatNaira } from "@/shared/lib/format-naira";
import { useClientHydrated } from "@/shared/lib/use-client-hydrated";

export function CartDrawer() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isClientHydrated = useClientHydrated();
  const {
    cartItems,
    cartSubtotal,
    cartError,
    isCartOpen,
    closeCart,
    removeFromCart,
    updateCartQuantity,
  } = useStore();
  const visibleCartItems = isClientHydrated ? cartItems : [];
  const visibleCartError = isClientHydrated ? cartError : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isCartOpen && !dialog.open) dialog.showModal();
    if (!isCartOpen && dialog.open) dialog.close();
  }, [isCartOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 m-0 h-dvh max-h-dvh w-screen max-w-none border-0 bg-transparent p-0 text-ink backdrop:bg-surface/75"
      onClose={closeCart}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeCart();
      }}
    >
      <section className="cart-drawer-panel ml-auto flex h-full w-full max-w-lg flex-col bg-paper">
        <header className="flex items-center justify-between border-b border-ink/20 px-5 py-5 sm:px-7">
          <h2
            id="cart-drawer-title"
            className="text-3xl font-bold uppercase tracking-tight"
          >
            Your bag
          </h2>
          <button
            type="button"
            onClick={closeCart}
            className="min-h-11 px-3 text-sm underline underline-offset-4"
          >
            Close
          </button>
        </header>

        {visibleCartError && (
          <p
            role="alert"
            className="mx-5 mt-4 border-l-2 border-accent pl-3 text-sm sm:mx-7"
          >
            {visibleCartError}
          </p>
        )}

        <div className="flex-1 overflow-y-auto px-5 sm:px-7">
          {visibleCartItems.length === 0 ? (
            <div className="py-12">
              <p className="text-2xl font-bold uppercase tracking-tight">
                Your bag is empty
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="mt-5 inline-flex min-h-11 items-center border-b border-ink text-sm font-semibold"
              >
                Shop the drop
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-ink/15">
              {visibleCartItems.map((line) => (
                <li
                  key={`${line.productId}-${line.size}`}
                  className="grid grid-cols-[88px_1fr] gap-4 py-5"
                >
                  <div className="relative aspect-[3/4] bg-ink/5">
                    {line.imageUrl && (
                      <Image
                        src={line.imageUrl}
                        alt={line.name}
                        fill
                        sizes="88px"
                        unoptimized
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <p className="font-medium">{line.name}</p>
                    <p className="mt-1 font-mono text-xs text-ink/65">
                      {line.sku} / SIZE {line.size}
                    </p>
                    <p className="mt-2 font-mono text-sm">
                      {formatNaira(line.priceKobo)}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <CartQuantityControl
                        name={line.name}
                        size={line.size}
                        quantity={line.quantity}
                        max={line.availableQuantity}
                        onChange={(quantity) =>
                          updateCartQuantity(
                            line.productId,
                            line.size,
                            quantity,
                          )
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(line.productId, line.size)
                        }
                        className="min-h-10 text-xs underline underline-offset-4"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {visibleCartItems.length > 0 && (
          <div className="border-t border-ink/20 px-5 py-5 sm:px-7">
            <div className="flex justify-between font-mono text-sm">
              <span>Subtotal</span>
              <span>{formatNaira(cartSubtotal)}</span>
            </div>
            <p className="mt-2 text-xs text-ink/65">
              Delivery is calculated at checkout.
            </p>
            <Link
              href="/cart"
              onClick={closeCart}
              className="cart-drawer-view-bag mt-5 flex min-h-12 items-center justify-center whitespace-nowrap px-5 text-sm font-semibold transition-colors"
            >
              View bag
            </Link>
          </div>
        )}
      </section>
    </dialog>
  );
}
