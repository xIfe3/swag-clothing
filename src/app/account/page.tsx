import type { Metadata } from "next";
import { AccountPanel } from "@/components/account/account-panel";
import { AccountNavigation } from "@/components/account/account-navigation";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = {
  title: "Account",
  description: "Manage your SWAG account and orders.",
};

export default function AccountPage() {
  return (
    <>
      <PageHeading title="Your account" />
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <AccountNavigation active="account" />
        <AccountPanel />
      </section>
    </>
  );
}
