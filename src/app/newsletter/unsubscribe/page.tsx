import Link from "next/link";
import { verifyNewsletterUnsubscribeSignature } from "@/server/newsletter-unsubscribe";
import { isValidEmail } from "@/server/http";

function firstValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

export default async function NewsletterUnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const email = firstValue(params.email);
  const signature = firstValue(params.signature);
  const success = firstValue(params.success);
  const validLink =
    isValidEmail(email) &&
    verifyNewsletterUnsubscribeSignature(email, signature);

  return (
    <main className="mx-auto min-h-[50dvh] max-w-3xl px-4 py-16 sm:px-6 lg:py-24">
      <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">
        SWAG District email
      </p>
      <h1 className="mt-3 font-display text-4xl font-black uppercase sm:text-5xl">
        {success === "1" ? "You are unsubscribed" : "Email preferences"}
      </h1>
      {success === "1" ? (
        <p className="mt-5 max-w-xl leading-7 text-ink/75">
          You will no longer receive marketing emails from SWAG District.
          Essential messages about orders and your account are not affected.
        </p>
      ) : validLink ? (
        <>
          <p className="mt-5 max-w-xl leading-7 text-ink/75">
            Confirm below to stop receiving SWAG District marketing emails.
          </p>
          <form action="/api/newsletter/unsubscribe" method="post" className="mt-7">
            <input type="hidden" name="email" value={email} />
            <input type="hidden" name="signature" value={signature} />
            <button
              type="submit"
              className="min-h-12 bg-ink px-5 text-sm font-semibold text-paper transition-transform active:translate-y-px"
            >
              Unsubscribe from marketing emails
            </button>
          </form>
        </>
      ) : (
        <p className="mt-5 max-w-xl leading-7 text-ink/75">
          This unsubscribe link is invalid. Use the link from a recent SWAG
          District email or contact our support team.
        </p>
      )}
      <Link
        href="/"
        className="mt-8 inline-flex min-h-11 items-center border-b border-ink/40 text-sm font-semibold hover:border-accent hover:text-accent"
      >
        Return to the shop
      </Link>
    </main>
  );
}
