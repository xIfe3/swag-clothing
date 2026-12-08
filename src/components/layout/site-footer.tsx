import Link from "next/link";
import { FooterNewsletterForm } from "@/components/newsletter/footer-newsletter-form";
import { BrandLogo } from "@/components/brand/brand-logo";

const shopLinks = [
  { href: "/shop", label: "Shop all" },
  { href: "/shipping-returns", label: "Shipping and returns" },
  { href: "/faq", label: "FAQ" },
];

const brandLinks = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/track-order", label: "Track an order" },
  { href: "/account", label: "Account" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

function FooterLinks({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.12em]">
        {title}
      </h2>
      <ul className="space-y-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-sm text-ink/75 underline-offset-4 hover:text-ink hover:underline"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter({
  storeName = "SWAG",
  logoUrl = "",
  brandStory = "",
  supportEmail = "",
  whatsappNumber = "",
}: {
  storeName?: string;
  logoUrl?: string;
  brandStory?: string;
  supportEmail?: string;
  whatsappNumber?: string;
}) {
  const whatsappDigits = whatsappNumber.replace(/\D/g, "");
  return (
    <footer className="border-t border-accent/45 bg-surface/45">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-x-8 gap-y-12 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1.2fr] md:gap-10 md:px-10 md:py-16">
        <div className="col-span-2 md:col-span-1">
          <Link
            href="/"
            aria-label={`${storeName} home`}
            className="inline-flex w-fit"
          >
            <BrandLogo
              storeName={storeName}
              logoUrl={logoUrl}
              className="h-20 max-w-[10rem]"
            />
          </Link>
          <p className="mt-4 max-w-56 text-sm leading-6 text-ink/75">
            {brandStory || "Independent Nigerian streetwear, released in numbered drops."}
          </p>
          {(supportEmail || whatsappDigits) && (
            <div className="mt-4 flex flex-col items-start gap-2 text-sm">
              {supportEmail && (
                <a
                  href={`mailto:${supportEmail}`}
                  className="underline underline-offset-4"
                >
                  {supportEmail}
                </a>
              )}
              {whatsappDigits && (
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-4"
                >
                  WhatsApp support
                </a>
              )}
            </div>
          )}
        </div>

        <FooterLinks title="Shop" links={shopLinks} />
        <FooterLinks title="Brand" links={brandLinks} />

        <div className="col-span-2 md:col-span-1">
          <h2 className="font-display text-2xl font-bold uppercase leading-none">
            Get the next drop first
          </h2>
          <p className="mt-3 max-w-64 text-sm leading-6 text-ink/75">
            Get release updates and early access to new drops.
          </p>
          <FooterNewsletterForm />
        </div>
      </div>

      <div className="border-t border-ink/20">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-4 text-xs text-ink/70 sm:px-6 md:flex-row md:items-center md:justify-between md:px-10">
          <p>© {storeName}. All rights reserved.</p>
          <p className="font-mono">MADE FOR THE NEXT DROP</p>
        </div>
      </div>
    </footer>
  );
}
