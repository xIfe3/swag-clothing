import type { Metadata } from "next";
import { AccountNavigation } from "@/components/account/account-navigation";
import { CustomerAddressBook } from "@/features/account/components/customer-address-book";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = {
  title: "Saved addresses",
  description: "Manage your SWAG delivery addresses.",
};

export default function AddressesPage() {
  return (
    <>
      <PageHeading title="Saved addresses" />
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <AccountNavigation active="addresses" />
        <CustomerAddressBook />
      </section>
    </>
  );
}
