import type { Metadata } from "next";
import { AccountNavigation } from "@/components/account/account-navigation";
import { OrderHistory } from "@/components/account/order-history";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = {
  title: "Order history",
  description: "View your SWAG order history.",
};

export default function OrderHistoryPage() {
  return (
    <>
      <PageHeading title="Order history" />
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <AccountNavigation active="orders" />
        <OrderHistory />
      </section>
    </>
  );
}
