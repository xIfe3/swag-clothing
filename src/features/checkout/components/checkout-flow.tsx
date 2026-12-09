"use client";

import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { useEffect, useState, type FormEvent } from "react";
import { useStore } from "@/components/providers/store-provider";
import { nigeriaStates } from "@/shared/config/delivery";
import type { OrderAddress, OrderContact } from "@/shared/types/commerce";
import { orderService, OrderServiceError } from "@/features/orders/services/order-service";
import { formatNaira } from "@/shared/lib/format-naira";
import { toKobo } from "@/shared/types/money";
import type { PublicStoreSettings } from "@/shared/types/store-settings";
import type { CustomerAddress } from "@/shared/types/customer-address";
import { useClientHydrated } from "@/shared/lib/use-client-hydrated";

type CheckoutStep = "contact" | "delivery" | "payment";

type PaystackCallbacks = {
  onSuccess: (transaction: { reference: string }) => void;
  onCancel: () => void;
  onError: (error: { message: string }) => void;
};

type PaystackPopInstance = {
  resumeTransaction: (
    accessCode: string,
    callbacks: PaystackCallbacks,
  ) => unknown;
};

declare global {
  interface Window {
    PaystackPop?: new () => PaystackPopInstance;
  }
}

function isPublicStoreSettings(value: unknown): value is PublicStoreSettings {
  if (
    typeof value !== "object" ||
    value === null ||
    !("deliveryFees" in value) ||
    !("profile" in value) ||
    typeof value.profile !== "object" ||
    value.profile === null
  ) {
    return false;
  }
  const fees = value.deliveryFees;
  const profile = value.profile;
  return (
    "name" in profile &&
    typeof profile.name === "string" &&
    "logoUrl" in profile &&
    typeof profile.logoUrl === "string" &&
    "brandStory" in profile &&
    typeof profile.brandStory === "string" &&
    "supportEmail" in profile &&
    typeof profile.supportEmail === "string" &&
    "whatsappNumber" in profile &&
    typeof profile.whatsappNumber === "string" &&
    typeof fees === "object" &&
    fees !== null &&
    "lagosNgn" in fees &&
    typeof fees.lagosNgn === "number" &&
    "otherNgn" in fees &&
    typeof fees.otherNgn === "number" &&
    "approved" in fees &&
    typeof fees.approved === "boolean" &&
    "checkoutEnabled" in value &&
    typeof value.checkoutEnabled === "boolean"
  );
}

const steps: readonly CheckoutStep[] = ["contact", "delivery", "payment"];

export function CheckoutFlow({ paymentFailed = false }: { paymentFailed?: boolean }) {
  const isClientHydrated = useClientHydrated();
  const {
    cartItems,
    cartSubtotal,
    isCartReady,
  } = useStore();
  const [step, setStep] = useState<CheckoutStep>("contact");
  const [contact, setContact] = useState<OrderContact>({
    email: "",
    fullName: "",
    phone: "",
  });
  const [address, setAddress] = useState<OrderAddress>({
    state: "",
    city: "",
    addressLine: "",
    postalCode: "",
  });
  const [error, setError] = useState(
    paymentFailed
      ? "Payment was not confirmed. Your bag is unchanged, so you can try again."
      : "",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaystackReady, setIsPaystackReady] = useState(false);
  const [paystackLoadError, setPaystackLoadError] = useState("");
  const [paymentSession, setPaymentSession] = useState<{
    accessCode: string;
    reference: string;
  } | null>(null);
  const [policiesAccepted, setPoliciesAccepted] = useState(false);
  const [storeSettings, setStoreSettings] = useState<PublicStoreSettings | null>(null);
  const [settingsError, setSettingsError] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [saveAddressToAccount, setSaveAddressToAccount] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadStoreSettings() {
      try {
        const response = await fetch("/api/store/settings", { cache: "no-store" });
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok || !isPublicStoreSettings(result)) {
          throw new Error("Store delivery settings could not be loaded.");
        }
        if (active) {
          setStoreSettings(result);
        }
      } catch {
        if (active) {
          setSettingsError("Checkout settings are unavailable. Please try again later.");
        }
      }
    }

    void loadStoreSettings();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadAccountAddresses() {
      try {
        const sessionResponse = await fetch("/api/account/session", { cache: "no-store" });
        const sessionBody: unknown = await sessionResponse.json().catch(() => null);
        if (
          !sessionResponse.ok ||
          typeof sessionBody !== "object" ||
          sessionBody === null ||
          !("email" in sessionBody) ||
          typeof sessionBody.email !== "string"
        ) {
          return;
        }
        const [profileResponse, addressesResponse] = await Promise.all([
          fetch("/api/account/profile", { cache: "no-store" }),
          fetch("/api/account/addresses", { cache: "no-store" }),
        ]);
        const [profileBody, addressesBody]: [unknown, unknown] = await Promise.all([
          profileResponse.json().catch(() => null),
          addressesResponse.json().catch(() => null),
        ]);
        if (!active) return;
        setAccountEmail(sessionBody.email);
        if (
          profileResponse.ok &&
          typeof profileBody === "object" &&
          profileBody !== null &&
          "profile" in profileBody &&
          typeof profileBody.profile === "object" &&
          profileBody.profile !== null
        ) {
          const profile = profileBody.profile;
          const fullName = "fullName" in profile ? profile.fullName : null;
          if (typeof fullName === "string") {
            setContact((current) => ({ ...current, fullName }));
          }
          const phone = "phone" in profile ? profile.phone : null;
          if (typeof phone === "string") {
            setContact((current) => ({ ...current, phone }));
          }
        }
        if (
          addressesResponse.ok &&
          typeof addressesBody === "object" &&
          addressesBody !== null &&
          "addresses" in addressesBody &&
          Array.isArray(addressesBody.addresses)
        ) {
          const addresses = addressesBody.addresses as CustomerAddress[];
          setSavedAddresses(addresses);
          const defaultAddress = addresses.find((item) => item.isDefault);
          if (defaultAddress) {
            setSelectedAddressId(defaultAddress.id);
            setAddress({
              state: defaultAddress.state,
              city: defaultAddress.city,
              addressLine: defaultAddress.addressLine,
              postalCode: defaultAddress.postalCode,
            });
            setContact((current) => ({
              ...current,
              fullName: defaultAddress.fullName,
              phone: defaultAddress.phone,
            }));
          }
        }
        setContact((current) => ({ ...current, email: sessionBody.email as string }));
      } catch {
        if (active) {
          setError("Saved account details could not be loaded. You can still enter delivery details manually.");
        }
      }
    }

    void loadAccountAddresses();
    return () => {
      active = false;
    };
  }, []);

  const deliveryFee = toKobo(
    (address.state && storeSettings
      ? address.state === "Lagos"
        ? storeSettings.deliveryFees.lagosNgn
        : storeSettings.deliveryFees.otherNgn
      : 0) * 100,
  );
  const orderTotal = toKobo(cartSubtotal + deliveryFee);
  const stepIndex = steps.indexOf(step);
  const paymentButtonLabel = isSubmitting
    ? "Opening Paystack..."
    : paystackLoadError
      ? "Paystack unavailable"
      : !isPaystackReady
        ? "Loading secure checkout..."
        : !storeSettings?.checkoutEnabled
          ? "Checkout unavailable"
          : !policiesAccepted
            ? "Accept store policies"
            : paymentSession
              ? "Try payment again"
              : "Pay with Paystack";

  async function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (step === "contact") {
      setStep("delivery");
      return;
    }
    if (saveAddressToAccount && accountEmail && !selectedAddressId) {
      try {
        const response = await fetch("/api/account/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            address: {
              label: "Checkout delivery",
              fullName: contact.fullName,
              phone: contact.phone,
              ...address,
              isDefault: savedAddresses.length === 0,
            },
          }),
        });
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            typeof result === "object" &&
              result !== null &&
              "error" in result &&
              typeof result.error === "string"
              ? result.error
              : "Delivery address could not be saved.",
          );
        }
        if (
          typeof result === "object" &&
          result !== null &&
          "address" in result &&
          typeof result.address === "object" &&
          result.address !== null &&
          "id" in result.address &&
          typeof result.address.id === "string"
        ) {
          const saved = result.address as CustomerAddress;
          setSavedAddresses((current) => [...current, saved]);
          setSelectedAddressId(saved.id);
        }
      } catch (issue) {
        setError(issue instanceof Error ? issue.message : "Delivery address could not be saved.");
        return;
      }
    }
    setStep("payment");
  }

  async function handlePlaceOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      if (!isPaystackReady || !window.PaystackPop) {
        throw new OrderServiceError(
          "Paystack checkout is still loading. Please wait a moment and try again.",
        );
      }

      const session =
        paymentSession ??
        (await orderService.initializePayment({
          contact,
          address,
          lines: cartItems,
          policiesAccepted,
        }));
      if (!paymentSession) {
        setPaymentSession(session);
      }

      const paystack = new window.PaystackPop();
      paystack.resumeTransaction(session.accessCode, {
        onSuccess: (transaction) => {
          if (transaction.reference !== session.reference) {
            setIsSubmitting(false);
            setError(
              "The payment reference did not match this order. Contact support before trying again.",
            );
            return;
          }
          const callbackUrl = new URL(
            `/api/payments/callback?reference=${encodeURIComponent(transaction.reference)}`,
            window.location.origin,
          );
          window.location.assign(callbackUrl.toString());
        },
        onCancel: () => {
          setIsSubmitting(false);
          setError(
            "Payment was canceled. Your order is not confirmed; you can reopen Paystack to try the same payment again.",
          );
        },
        onError: (issue) => {
          setIsSubmitting(false);
          setError(
            issue.message
              ? `Paystack checkout could not be opened: ${issue.message}`
              : "Paystack checkout could not be opened. Please try again.",
          );
        },
      });
    } catch (issue) {
      setIsSubmitting(false);
      setError(
        issue instanceof OrderServiceError
          ? issue.message
          : "Your order could not be placed. Please try again.",
      );
    }
  }

  if (!isClientHydrated || !isCartReady) {
    return <p role="status">Loading your order...</p>;
  }

  if (cartItems.length === 0) {
    return (
      <div className="border-y border-ink/20 py-10">
        <p className="font-display text-3xl font-bold uppercase">
          Nothing to check out
        </p>
        <Link
          href="/shop"
          className="mt-5 inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Return to shop
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
      <section>
        {step === "payment" && (
          <Script
            src="https://js.paystack.co/v2/inline.js"
            strategy="afterInteractive"
            onReady={() => {
              setIsPaystackReady(true);
              setPaystackLoadError("");
            }}
            onError={() => {
              setIsPaystackReady(false);
              setPaystackLoadError(
                "Paystack checkout could not be loaded. Check your connection, then reload this page.",
              );
            }}
          />
        )}
        <ol
          aria-label="Checkout progress"
          className="mb-8 grid grid-cols-3 border-b border-ink/20"
        >
          {steps.map((item, index) => (
            <li
              key={item}
              className={`border-b-2 py-3 text-xs capitalize ${
                index <= stepIndex
                  ? "border-ink font-semibold"
                  : "border-transparent text-ink/55"
              }`}
              aria-current={item === step ? "step" : undefined}
            >
              {item}
            </li>
          ))}
        </ol>
        {error && (
          <p role="alert" className="mb-6 border-l-2 border-accent pl-3 text-sm">
            {error}
          </p>
        )}
        {settingsError && (
          <p role="alert" className="mb-6 border-l-2 border-accent pl-3 text-sm">
            {settingsError}
          </p>
        )}

        {step === "contact" && (
          <form onSubmit={handleContinue} className="space-y-5">
            <div>
              <h2 className="font-display text-3xl font-bold uppercase">
                Contact
              </h2>
              <p className="mt-2 text-sm text-ink/70">
                Checkout as a guest. No account is needed.
              </p>
            </div>
            <div>
              <label htmlFor="checkout-email" className="mb-2 block text-sm">
                Email address
              </label>
              <input
                id="checkout-email"
                type="email"
                autoComplete="email"
                required
                value={contact.email}
                onChange={(event) =>
                  setContact({ ...contact, email: event.target.value })
                }
                className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="checkout-name" className="mb-2 block text-sm">
                Full name
              </label>
              <input
                id="checkout-name"
                autoComplete="name"
                required
                value={contact.fullName}
                onChange={(event) =>
                  setContact({ ...contact, fullName: event.target.value })
                }
                className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="checkout-phone" className="mb-2 block text-sm">
                Phone number
              </label>
              <input
                id="checkout-phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                required
                value={contact.phone}
                onChange={(event) =>
                  setContact({ ...contact, phone: event.target.value })
                }
                className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="min-h-12 w-full bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink sm:w-auto sm:min-w-56"
            >
              Continue to delivery
            </button>
          </form>
        )}

        {step === "delivery" && (
          <form onSubmit={handleContinue} className="space-y-5">
            <div>
              <h2 className="font-display text-3xl font-bold uppercase">
                Delivery
              </h2>
              <p className="mt-2 text-sm text-ink/70">
                Choose a state to calculate the delivery fee.
              </p>
            </div>
            {accountEmail && savedAddresses.length > 0 && (
              <label className="block text-sm">
                Use a saved address
                <select
                  value={selectedAddressId}
                  onChange={(event) => {
                    const selected = savedAddresses.find((item) => item.id === event.target.value);
                    setSelectedAddressId(event.target.value);
                    setSaveAddressToAccount(false);
                    if (selected) {
                      setAddress({
                        state: selected.state,
                        city: selected.city,
                        addressLine: selected.addressLine,
                        postalCode: selected.postalCode,
                      });
                      setContact((current) => ({
                        ...current,
                        fullName: selected.fullName,
                        phone: selected.phone,
                      }));
                    }
                  }}
                  className="mt-2 min-h-12 w-full border border-ink/25 bg-paper px-3 text-sm"
                >
                  <option value="">Enter a new address</option>
                  {savedAddresses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label} / {item.city}, {item.state}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div>
              <label htmlFor="delivery-state" className="mb-2 block text-sm">
                State
              </label>
              <select
                id="delivery-state"
                required
                value={address.state}
                onChange={(event) =>
                  setAddress({ ...address, state: event.target.value })
                }
                className="min-h-12 w-full border border-ink/25 bg-paper px-3 text-sm"
              >
                <option value="">Select a state</option>
                {nigeriaStates.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="delivery-city" className="mb-2 block text-sm">
                City or town
              </label>
              <input
                id="delivery-city"
                autoComplete="address-level2"
                required
                value={address.city}
                onChange={(event) =>
                  setAddress({ ...address, city: event.target.value })
                }
                className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm"
              />
            </div>
            {accountEmail && (
              <label className="flex items-start gap-3 text-sm leading-6">
                <input
                  type="checkbox"
                  checked={saveAddressToAccount}
                  disabled={Boolean(selectedAddressId)}
                  onChange={(event) => setSaveAddressToAccount(event.target.checked)}
                  className="mt-1 size-4 accent-ink"
                />
                <span>Save this address to your account for next time.</span>
              </label>
            )}
            <div>
              <label htmlFor="delivery-address" className="mb-2 block text-sm">
                Street address
              </label>
              <input
                id="delivery-address"
                autoComplete="street-address"
                required
                value={address.addressLine}
                onChange={(event) =>
                  setAddress({ ...address, addressLine: event.target.value })
                }
                className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="delivery-postal" className="mb-2 block text-sm">
                Postal code <span className="text-ink/60">(optional)</span>
              </label>
              <input
                id="delivery-postal"
                autoComplete="postal-code"
                value={address.postalCode}
                onChange={(event) =>
                  setAddress({ ...address, postalCode: event.target.value })
                }
                className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm"
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setStep("contact")}
                className="min-h-12 px-4 text-sm underline underline-offset-4"
              >
                Back to contact
              </button>
              <button
                type="submit"
                className="min-h-12 bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink sm:min-w-56"
              >
                Continue to payment
              </button>
            </div>
          </form>
        )}

        {step === "payment" && (
          <form onSubmit={handlePlaceOrder} className="space-y-5">
            <div>
              <h2 className="font-display text-3xl font-bold uppercase">
                Payment
              </h2>
              <p className="mt-2 text-sm text-ink/70">
                Pay securely in the Paystack checkout popup. Your card details
                are handled by Paystack.
              </p>
            </div>
            <div className="border border-ink/25 p-4">
              <p className="font-semibold">Paystack</p>
              <p className="mt-2 text-sm leading-6 text-ink/70">
                Your order is confirmed only after Paystack verifies payment.
              </p>
            </div>
            <div className="border-t border-ink/20 pt-4 text-sm">
              <p>{contact.fullName}</p>
              <p className="mt-1">{contact.email}</p>
              <p className="mt-1">{address.addressLine}, {address.city}, {address.state}</p>
            </div>
            <label className="flex items-start gap-3 text-sm leading-6">
              <input
                type="checkbox"
                required
                checked={policiesAccepted}
                onChange={(event) => setPoliciesAccepted(event.target.checked)}
                className="mt-1 size-4 accent-ink"
              />
              <span>
                I agree to the{" "}
                <Link className="underline underline-offset-2" href="/terms">
                  Terms of Sale
                </Link>{" "}
                and{" "}
                <Link
                  className="underline underline-offset-2"
                  href="/shipping-returns"
                >
                  Shipping and Returns policy
                </Link>
                .
              </span>
            </label>
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setPaymentSession(null);
                  setStep("delivery");
                }}
                className="min-h-12 px-4 text-sm underline underline-offset-4"
              >
                Back to delivery
              </button>
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  !isPaystackReady ||
                  !storeSettings?.checkoutEnabled ||
                  !policiesAccepted
                }
                className="min-h-12 bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink disabled:cursor-wait disabled:opacity-60 sm:min-w-56"
              >
                {paymentButtonLabel}
              </button>
            </div>
            {paystackLoadError && (
              <p role="alert" className="text-sm text-accent">
                {paystackLoadError}
              </p>
            )}
          </form>
        )}
      </section>

      <aside className="h-fit border border-ink/20 p-5 sm:p-6 lg:sticky lg:top-6">
        <h2 className="font-display text-2xl font-bold uppercase">
          Order summary
        </h2>
        <ul className="mt-5 space-y-4">
          {cartItems.map((line) => (
            <li
              key={`${line.productId}-${line.size}`}
              className="grid grid-cols-[56px_1fr_auto] items-center gap-3"
            >
              <div className="relative aspect-[3/4] bg-ink/5">
                {line.imageUrl && (
                  <Image
                    src={line.imageUrl}
                    alt=""
                    fill
                    sizes="56px"
                    unoptimized
                    className="object-cover"
                  />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{line.name}</p>
                <p className="mt-1 font-mono text-[10px] text-ink/65">
                  {line.size} / QTY {line.quantity}
                </p>
              </div>
              <p className="font-mono text-xs">
                {formatNaira(
                  toKobo(line.priceKobo * line.quantity),
                )}
              </p>
            </li>
          ))}
        </ul>
        <div className="mt-5 space-y-3 border-t border-ink/20 pt-4 font-mono text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatNaira(cartSubtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery</span>
            <span>
              {address.state ? formatNaira(deliveryFee) : "Select a state"}
            </span>
          </div>
          <div className="flex justify-between border-t border-ink/20 pt-3 font-bold">
            <span>Total</span>
            <span>{formatNaira(orderTotal)}</span>
          </div>
        </div>
        {!storeSettings?.checkoutEnabled && !settingsError && (
          <p role="status" className="mt-5 border-l-2 border-accent pl-3 text-sm">
            The store has not approved its delivery rates and policies yet.
            Checkout will open when the admin finishes setup.
          </p>
        )}
      </aside>
    </div>
  );
}
