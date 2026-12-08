import type { Metadata } from "next";
import { FooterNewsletterForm } from "@/components/newsletter/footer-newsletter-form";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = {
  title: "Newsletter",
  description: "Get the next SWAG drop first.",
};

export default function NewsletterPage() {
  return (
    <>
      <PageHeading
        label="THE DROP LIST"
        title="Get the next drop first"
        description="Release dates, restocks and early access. Straight to your inbox."
      />
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="max-w-xl">
          <p className="text-sm leading-6 text-ink/75">
            Sign up to receive release dates, restocks and early access emails.
          </p>
          <FooterNewsletterForm idPrefix="newsletter" />
        </div>
      </section>
    </>
  );
}
