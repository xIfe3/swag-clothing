import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderConfirmation } from "@/features/orders/components/order-confirmation";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = {
  title: "Order received",
  description: "Your SWAG order confirmation.",
};

type OrderSuccessPageProps = {
  params: Promise<{ orderNumber: string }>;
};

async function OrderSuccessContent({ params }: OrderSuccessPageProps) {
  const { orderNumber } = await params;

  return <OrderConfirmation orderNumber={orderNumber} />;
}

export default function OrderSuccessPage(props: OrderSuccessPageProps) {
  return (
    <>
      <PageHeading label="THANK YOU" title="Order received" />
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <Suspense fallback={<p role="status">Loading order details...</p>}>
          <OrderSuccessContent {...props} />
        </Suspense>
      </section>
    </>
  );
}
