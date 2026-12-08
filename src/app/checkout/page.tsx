import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import { CheckoutFlow } from "@/features/checkout/components/checkout-flow";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Guest checkout for the SWAG Drop Archive.",
};

type CheckoutPageProps = {
  searchParams: Promise<{ payment?: string | string[] }>;
};

async function CheckoutContent({
  searchParams,
}: CheckoutPageProps) {
  const params = await searchParams;
  return <CheckoutFlow paymentFailed={params.payment === "failed"} />;
}

export default function CheckoutPage(props: CheckoutPageProps) {
  return (
    <>
      <PageHeading title="Checkout" />
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <Suspense fallback={<p role="status">Loading checkout...</p>}>
          <CheckoutContent {...props} />
        </Suspense>
      </div>
    </>
  );
}
