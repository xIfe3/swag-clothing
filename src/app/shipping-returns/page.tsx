import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeading } from "@/components/ui/page-heading";
import { nigeriaStates } from "@/shared/config/delivery";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Shipping and returns",
  description: "Shipping and returns information for SWAG orders.",
};

async function ShippingReturnsDetails() {
  const settings = process.env.DATABASE_URL
    ? (await connection(), await getStoreSettings())
    : null;
  return (
      <section className="mx-auto grid max-w-[1440px] gap-10 px-4 py-10 sm:px-6 md:grid-cols-2 lg:px-10 lg:py-14">
        <article>
          <h2 className="font-display text-3xl font-bold uppercase">
            Delivery
          </h2>
          {settings ? (
            <p className="mt-4 text-sm leading-6 text-ink/75">
              {settings.deliveryFees.approved
                ? `Delivery costs NGN ${settings.deliveryFees.lagosNgn.toLocaleString("en-NG")} in Lagos and NGN ${settings.deliveryFees.otherNgn.toLocaleString("en-NG")} in other states.`
                : "Delivery rates are being confirmed. Checkout is not available until approved rates are published."}
            </p>
          ) : (
            <p className="mt-4 text-sm leading-6 text-ink/75">
              Delivery rates and timelines are being prepared before the store opens.
            </p>
          )}
          <h3 className="mt-7 text-xs font-semibold uppercase tracking-[0.1em]">
            Available destinations in the prototype
          </h3>
          <p className="mt-3 text-sm leading-6 text-ink/75">
            {nigeriaStates.join(", ")}.
          </p>
        </article>
        <article className="border-t border-ink/20 pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
          <h2 className="font-display text-3xl font-bold uppercase">
            Returns and exchanges
          </h2>
          {settings?.policies.shippingReturns ? (
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-ink/75">
              {settings.policies.shippingReturns}
            </p>
          ) : (
            <p className="mt-4 border-l-2 border-accent pl-3 text-sm leading-6">
              The return and exchange policy is being prepared. Checkout will
              remain unavailable until the approved policy is published.
            </p>
          )}
        </article>
      </section>
  );
}

export default function ShippingReturnsPage() {
  return (
    <>
      <PageHeading
        title="Shipping and returns"
        description="Delivery is calculated by destination at checkout. Final terms need store approval before launch."
      />
      <Suspense
        fallback={
          <section
            aria-busy="true"
            className="mx-auto min-h-[45dvh] max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10"
          >
            <p role="status">Loading shipping information...</p>
          </section>
        }
      >
        <ShippingReturnsDetails />
      </Suspense>
    </>
  );
}
