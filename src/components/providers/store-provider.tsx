"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { GarmentSize, Product } from "@/features/catalog/types";
import { CartDrawer } from "@/components/cart/cart-drawer";
import type { CartLine } from "@/shared/types/commerce";
import { toCartLine } from "@/shared/types/commerce";
import type { Kobo } from "@/shared/types/money";
import { toKobo } from "@/shared/types/money";
import { createPersistentStore } from "@/shared/lib/persistent-store";
import { useClientHydrated } from "@/shared/lib/use-client-hydrated";
import { accountService } from "@/features/account/services/account-service";

interface StoreContextValue {
  cartItems: readonly CartLine[];
  cartCount: number;
  cartSubtotal: Kobo;
  cartError: string | null;
  isCartReady: boolean;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (
    product: Product,
    size: GarmentSize,
    quantity?: number,
  ) => { ok: true } | { ok: false; message: string };
  removeFromCart: (productId: string, size: GarmentSize) => void;
  clearCart: () => void;
  updateCartQuantity: (
    productId: string,
    size: GarmentSize,
    quantity: number,
  ) => void;
  wishlistIds: readonly string[];
  wishlistSyncError: string | null;
  retryWishlistSync: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const garmentSizes: readonly GarmentSize[] = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
];
const emptyCartItems: readonly CartLine[] = [];
const emptyWishlistIds: readonly string[] = [];

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;
  const line = value as Record<string, unknown>;

  return (
    typeof line.productId === "string" &&
    typeof line.slug === "string" &&
    typeof line.name === "string" &&
    typeof line.sku === "string" &&
    typeof line.imageUrl === "string" &&
    typeof line.priceKobo === "number" &&
    Number.isSafeInteger(line.priceKobo) &&
    line.priceKobo >= 0 &&
    typeof line.size === "string" &&
    garmentSizes.includes(line.size as GarmentSize) &&
    typeof line.quantity === "number" &&
    Number.isSafeInteger(line.quantity) &&
    line.quantity > 0 &&
    typeof line.availableQuantity === "number" &&
    Number.isSafeInteger(line.availableQuantity) &&
    line.availableQuantity > 0 &&
    line.quantity <= line.availableQuantity
  );
}

function readStoredArray<T>(
  guard: (value: unknown) => value is T,
): (value: unknown) => value is T[] {
  return (value: unknown): value is T[] =>
    Array.isArray(value) && value.every(guard);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

const cartStore = createPersistentStore({
  key: "swag-cart-v1",
  initialValue: [] as CartLine[],
  isValid: readStoredArray(isCartLine),
  invalidMessage: "Saved cart data is invalid. Clear this browser's saved data and try again.",
  storageErrorMessage: "Cart data could not be read or saved in this browser.",
});

const wishlistStore = createPersistentStore({
  key: "swag-wishlist-v1",
  initialValue: [] as string[],
  isValid: readStoredArray(isString),
  invalidMessage: "Saved wishlist data is invalid. Clear this browser's saved data and try again.",
  storageErrorMessage: "Wishlist data could not be read or saved in this browser.",
});

const wishlistOwnerStore = createPersistentStore({
  key: "swag-wishlist-owner-v1",
  initialValue: null as string | null,
  isValid: (value: unknown): value is string | null =>
    value === null || typeof value === "string",
  invalidMessage: "Saved wishlist account information is invalid.",
  storageErrorMessage: "Wishlist account information could not be read or saved.",
});

function readProductIds(value: unknown) {
  if (
    typeof value !== "object" ||
    value === null ||
    !("productIds" in value) ||
    !Array.isArray(value.productIds) ||
    !value.productIds.every(isProductId)
  ) {
    throw new Error("Wishlist service returned invalid information.");
  }
  return value.productIds;
}

function isProductId(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,120}$/.test(value);
}

function sameProductIds(left: readonly string[], right: readonly string[]) {
  return (
    left.length === right.length &&
    left.every((productId) => right.includes(productId))
  );
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const isClientHydrated = useClientHydrated();
  const cartSnapshot = useSyncExternalStore(
    cartStore.subscribe,
    cartStore.getSnapshot,
    cartStore.getServerSnapshot,
  );
  const wishlistSnapshot = useSyncExternalStore(
    wishlistStore.subscribe,
    wishlistStore.getSnapshot,
    wishlistStore.getServerSnapshot,
  );
  const accountSnapshot = useSyncExternalStore(
    accountService.subscribe,
    accountService.getSnapshot,
    accountService.getServerSnapshot,
  );
  const wishlistOwnerSnapshot = useSyncExternalStore(
    wishlistOwnerStore.subscribe,
    wishlistOwnerStore.getSnapshot,
    wishlistOwnerStore.getServerSnapshot,
  );
  const cartItems = isClientHydrated ? cartSnapshot.value : emptyCartItems;
  const wishlistIds = isClientHydrated
    ? wishlistSnapshot.value
    : emptyWishlistIds;
  const accountEmail =
    isClientHydrated && accountSnapshot.hydrated
      ? accountSnapshot.value
      : null;
  const isCartReady = isClientHydrated && cartSnapshot.hydrated;
  const cartError = isClientHydrated
    ? cartSnapshot.error ?? wishlistSnapshot.error
    : null;
  const [wishlistSyncError, setWishlistSyncError] = useState<string | null>(null);
  const [wishlistSyncedEmail, setWishlistSyncedEmail] = useState<string | null>(null);
  const [wishlistSyncRetryCount, setWishlistSyncRetryCount] = useState(0);
  const activeWishlistEmail = useRef<string | null>(null);
  const wishlistSaveQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (
      !isClientHydrated ||
      !accountSnapshot.hydrated ||
      !wishlistSnapshot.hydrated ||
      !wishlistOwnerSnapshot.hydrated
    ) return;
    if (!accountEmail) {
      activeWishlistEmail.current = null;
      return;
    }
    if (wishlistSyncedEmail === accountEmail) return;
    if (activeWishlistEmail.current === accountEmail) return;
    activeWishlistEmail.current = accountEmail;
    let active = true;
    async function syncWishlist() {
      try {
        const response = await fetch("/api/account/wishlist", { cache: "no-store" });
        const result: unknown = await response.json().catch(() => null);
        if (response.status === 401) {
          await accountService.refreshSession();
          return;
        }
        if (!response.ok) throw new Error("Your saved wishlist could not be loaded.");
        const serverIds = readProductIds(result);
        const owner = wishlistOwnerSnapshot.value;
        const currentLocalIds = wishlistStore.getSnapshot().value;
        const initialIds =
          owner === null || owner === accountEmail
            ? [...new Set([...serverIds, ...currentLocalIds])]
            : serverIds;
        if (!sameProductIds(currentLocalIds, initialIds)) {
          wishlistStore.set(initialIds);
        }
        const saveResponse = await fetch("/api/account/wishlist", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productIds: initialIds }),
        });
        const savedResult: unknown = await saveResponse.json().catch(() => null);
        if (!saveResponse.ok) throw new Error("Your saved wishlist could not be synced.");
        readProductIds(savedResult);
        if (!active) return;
        if (wishlistOwnerSnapshot.value !== accountEmail) {
          wishlistOwnerStore.set(accountEmail);
        }
        setWishlistSyncError(null);
        setWishlistSyncedEmail(accountEmail);
      } catch (issue) {
        if (!active) return;
        activeWishlistEmail.current = null;
        setWishlistSyncError(
          issue instanceof Error ? issue.message : "Your saved wishlist could not be synced.",
        );
      }
    }
    void syncWishlist();
    return () => {
      active = false;
      if (activeWishlistEmail.current === accountEmail) {
        activeWishlistEmail.current = null;
      }
    };
  }, [
    accountEmail,
    accountSnapshot.hydrated,
    isClientHydrated,
    wishlistOwnerSnapshot.hydrated,
    wishlistOwnerSnapshot.value,
    wishlistSnapshot.hydrated,
    wishlistSyncedEmail,
    wishlistSyncRetryCount,
  ]);

  useEffect(() => {
    if (
      !isClientHydrated ||
      !accountEmail ||
      wishlistSyncedEmail !== accountEmail ||
      !wishlistSnapshot.hydrated
    ) {
      return;
    }
    const timeout = window.setTimeout(async () => {
      const saveLatestWishlist = async () => {
        try {
          const response = await fetch("/api/account/wishlist", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productIds: wishlistStore.getSnapshot().value,
            }),
          });
          const result: unknown = await response.json().catch(() => null);
          if (!response.ok) {
            throw new Error("Wishlist changes could not be saved to your account.");
          }
          readProductIds(result);
          setWishlistSyncError(null);
        } catch (issue) {
          setWishlistSyncError(
            issue instanceof Error
              ? issue.message
              : "Wishlist changes could not be saved to your account.",
          );
        }
      };
      wishlistSaveQueue.current = wishlistSaveQueue.current
        .catch(() => undefined)
        .then(saveLatestWishlist);
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [
    accountEmail,
    isClientHydrated,
    wishlistIds,
    wishlistSnapshot.hydrated,
    wishlistSyncedEmail,
  ]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const retryWishlistSync = useCallback(
    () => setWishlistSyncRetryCount((count) => count + 1),
    [],
  );

  const addToCart = useCallback(
    (
      product: Product,
      size: GarmentSize,
      quantity = 1,
    ): { ok: true } | { ok: false; message: string } => {
      if (!Number.isSafeInteger(quantity) || quantity < 1) {
        return { ok: false, message: "Choose a valid quantity." };
      }

      const availableQuantity = product.stockBySize[size] ?? 0;
      if (availableQuantity < 1) {
        return { ok: false, message: `${size} is sold out.` };
      }

      const current = cartStore.getSnapshot().value;
      const existing = current.find(
        (line) => line.productId === product.id && line.size === size,
      );
      if (existing && existing.quantity + quantity > availableQuantity) {
        return {
          ok: false,
          message: `Only ${availableQuantity} available in size ${size}.`,
        };
      }

      const next = existing
        ? current.map((line) =>
            line.productId === product.id && line.size === size
              ? { ...line, quantity: line.quantity + quantity }
              : line,
          )
        : [...current, toCartLine(product, size, quantity)];
      cartStore.set(next);

      return { ok: true };
    },
    [],
  );

  const removeFromCart = useCallback(
    (productId: string, size: GarmentSize) => {
      cartStore.set(
        cartStore.getSnapshot().value.filter(
          (line) => line.productId !== productId || line.size !== size,
        ),
      );
    },
    [],
  );

  const clearCart = useCallback(() => cartStore.set([]), []);

  const updateCartQuantity = useCallback(
    (productId: string, size: GarmentSize, quantity: number) => {
      if (quantity < 1) {
        removeFromCart(productId, size);
        return;
      }
      const current = cartStore.getSnapshot().value;
      const target = current.find(
        (line) => line.productId === productId && line.size === size,
      );
      if (target && target.availableQuantity < 1) {
        removeFromCart(productId, size);
        return;
      }
      cartStore.set(
        current.map((line) =>
          line.productId === productId && line.size === size
            ? { ...line, quantity: Math.min(quantity, line.availableQuantity) }
            : line,
        ),
      );
    },
    [removeFromCart],
  );

  const toggleWishlist = useCallback((productId: string) => {
    const current = wishlistStore.getSnapshot().value;
    wishlistStore.set(
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds],
  );

  const cartCount = cartItems.reduce((sum, line) => sum + line.quantity, 0);
  const cartSubtotal = toKobo(
    cartItems.reduce((sum, line) => sum + line.priceKobo * line.quantity, 0),
  );

  const value = useMemo(
    () => ({
      cartItems,
      cartCount,
      cartSubtotal,
      cartError,
      isCartReady,
      isCartOpen,
      openCart,
      closeCart,
      addToCart,
      removeFromCart,
      clearCart,
      updateCartQuantity,
      wishlistIds,
      wishlistSyncError,
      retryWishlistSync,
      toggleWishlist,
      isWishlisted,
    }),
    [
      addToCart,
      cartCount,
      cartError,
      cartItems,
      cartSubtotal,
      clearCart,
      closeCart,
      isCartOpen,
      isCartReady,
      isWishlisted,
      retryWishlistSync,
      openCart,
      removeFromCart,
      toggleWishlist,
      updateCartQuantity,
      wishlistIds,
      wishlistSyncError,
    ],
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      <CartDrawer />
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used inside StoreProvider.");
  }
  return context;
}
