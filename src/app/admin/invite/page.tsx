import type { Metadata } from "next";
import { AdminInviteForm } from "@/components/admin/admin-invite-form";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = {
  title: "Accept admin invitation",
  referrer: "no-referrer",
};

export default async function AdminInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  return (
    <>
      <PageHeading
        title="Accept admin invitation"
        description="Enter the six-digit verification code sent to your invited email address."
      />
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <AdminInviteForm inviteToken={token} />
      </section>
    </>
  );
}
