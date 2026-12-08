import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SuperadminSetupForm } from "@/components/admin/superadmin-setup-form";
import { PageHeading } from "@/components/ui/page-heading";
import { isSuperadminSetupAvailable } from "@/server/superadmin-setup";

export const metadata: Metadata = {
  title: "Initial superadmin setup",
  robots: { index: false, follow: false },
};

async function SuperadminSetupAvailability() {
  await cookies();
  if (!(await isSuperadminSetupAvailable())) notFound();

  return (
    <>
      <PageHeading
        title="Initial superadmin setup"
        description="Verify the owner email and use the one-time server setup key to create the store owner account."
      />
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <SuperadminSetupForm />
      </section>
    </>
  );
}

export default function SuperadminSetupPage() {
  return (
    <Suspense
      fallback={
        <section
          aria-busy="true"
          className="mx-auto min-h-[40dvh] max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10"
        >
          <p role="status">Checking initial setup status...</p>
        </section>
      }
    >
      <SuperadminSetupAvailability />
    </Suspense>
  );
}
