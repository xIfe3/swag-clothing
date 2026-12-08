import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderLookup } from "@/components/orders/order-lookup";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = {
  title: "Track an order",
  description: "Look up a SWAG order using the order number and checkout email.",
};

type TrackOrderPageProps = {
  searchParams: Promise<{ order?: string; email?: string }>;
};

async function TrackOrderContent({ searchParams }: TrackOrderPageProps) {
  const params = await searchParams;

  return (
    <OrderLookup
      initialOrderNumber={params.order ?? ""}
      initialEmail={params.email ?? ""}
    />
  );
}

export default function TrackOrderPage(props: TrackOrderPageProps) {
  return (
    <>
      <PageHeading
        title="Track your order"
        description="Guest orders can be looked up with the number from your confirmation and the email used at checkout."
      />
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <Suspense fallback={<p role="status">Loading order lookup...</p>}>
          <TrackOrderContent {...props} />
        </Suspense>
      </section>
    </>
  );
}
