import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ContactForm } from "@/components/contact/contact-form";
import { PageHeading } from "@/components/ui/page-heading";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact SWAG customer support.",
};

async function ContactDetails() {
  const settings = process.env.DATABASE_URL
    ? (await connection(), await getStoreSettings())
    : null;
  const whatsAppNumber = (
    settings?.profile.whatsappNumber ||
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    ""
  ).replace(
    /\D/g,
    "",
  );
  const supportEmail =
    settings?.profile.supportEmail || process.env.NEXT_PUBLIC_SUPPORT_EMAIL;

  return (
    <div>
      <h2 className="font-display text-2xl font-bold uppercase">WhatsApp</h2>
      {whatsAppNumber ? (
        <a
          href={`https://wa.me/${whatsAppNumber}`}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Message us on WhatsApp
        </a>
      ) : (
        <p className="mt-3 max-w-sm text-sm leading-6 text-ink/70">
          WhatsApp support is not connected yet. Add the support number in the
          admin store settings before launch.
        </p>
      )}
      {supportEmail && (
        <p className="mt-5 text-sm">
          Email:{" "}
          <a
            className="underline underline-offset-4"
            href={`mailto:${supportEmail}`}
          >
            {supportEmail}
          </a>
        </p>
      )}
      <p className="mt-8 border-t border-ink/20 pt-4 text-xs leading-5 text-ink/65">
        Messages are sent to the configured support inbox. If the inbox is not
        configured, the form will show an error instead of saving a message
        locally.
      </p>
    </div>
  );
}

export default function ContactPage() {
  return (
    <>
      <PageHeading
        title="Contact"
        description="Questions about a size, an order or the next drop? Send a message."
      />
      <section className="mx-auto grid max-w-[1440px] gap-10 px-4 py-10 sm:px-6 md:grid-cols-[0.7fr_1.3fr] lg:px-10 lg:py-14">
        <Suspense
          fallback={
            <div aria-busy="true" className="min-h-64">
              <p role="status">Loading support details...</p>
            </div>
          }
        >
          <ContactDetails />
        </Suspense>
        <ContactForm />
      </section>
    </>
  );
}
