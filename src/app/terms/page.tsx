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
  title: "Terms of sale",
  description: "Terms of sale for purchases from SWAG in Nigeria.",
};

async function TermsPolicy() {
  const settings = process.env.DATABASE_URL
    ? (await connection(), await getStoreSettings())
    : null;
  const defaultPolicies = getDefaultLegalPolicies(settings?.profile);
  const policyText = settings?.policies.terms.trim() || defaultPolicies.terms;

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

export default function TermsPage() {
  return (
    <>
      <PageHeading
        title="Terms of sale"
        description="The terms that apply when placing an order with the store."
      />
      <Suspense
        fallback={
          <article
            aria-busy="true"
            className="mx-auto min-h-[40dvh] max-w-[900px] px-4 py-10 sm:px-6 lg:px-10"
          >
            <p role="status">Loading current terms...</p>
          </article>
        }
      >
        <TermsPolicy />
      </Suspense>
    </>
  );
}
