import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  PolicyDocument,
  PolicyReviewNotice,
} from "@/components/legal/policy-document";
import { PageHeading } from "@/components/ui/page-heading";
import { getStoreSettings } from "@/server/store-settings";
import { getDefaultLegalPolicies } from "@/shared/content/legal-policies";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How SWAG collects and protects customer information.",
};

async function PrivacyPolicy() {
  const settings = process.env.DATABASE_URL
    ? (await connection(), await getStoreSettings())
    : null;
  const defaultPolicies = getDefaultLegalPolicies(settings?.profile);
  const policyText = settings?.policies.privacy.trim() || defaultPolicies.privacy;

  return (
    <article className="mx-auto max-w-[900px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <PolicyReviewNotice
        content={policyText}
        approved={settings?.policies.approved ?? false}
      />
      <PolicyDocument content={policyText} />
    </article>
  );
}

export default function PrivacyPage() {
  return (
    <>
      <PageHeading
        title="Privacy"
        description="How the store handles customer information."
      />
      <Suspense
        fallback={
          <article
            aria-busy="true"
            className="mx-auto min-h-[40dvh] max-w-[900px] px-4 py-10 sm:px-6 lg:px-10"
          >
            <p role="status">Loading current privacy information...</p>
          </article>
        }
      >
        <PrivacyPolicy />
      </Suspense>
    </>
  );
}
