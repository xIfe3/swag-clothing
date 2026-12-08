import Link from "next/link";
import { CartButton } from "@/components/cart/cart-button";
import { BrandLogo } from "@/components/brand/brand-logo";

const navigation = [
  { href: "/shop", label: "Shop" },
  { href: "/#new-arrivals", label: "New arrivals" },
  { href: "/shop?drop=001", label: "Collections" },
  { href: "/about", label: "About" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/account", label: "Account" },
];

function Navigation({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Main navigation" className={className}>
      {navigation.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.12em] underline-offset-4 hover:underline"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function SiteHeader({
  storeName = "SWAG",
  logoUrl = "",
}: {
  storeName?: string;
  logoUrl?: string;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-ink/15 bg-paper text-ink">
      <div className="mx-auto grid min-h-[68px] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-10">
        <Link
          href="/"
          aria-label={`${storeName} home`}
          className="flex w-fit items-center"
        >
          <BrandLogo
            storeName={storeName}
            logoUrl={logoUrl}
            className="h-14 max-w-[7rem]"
          />
        </Link>

        <Navigation className="hidden items-center justify-center gap-5 lg:flex xl:gap-7" />

        <div className="col-start-3 flex items-center justify-end gap-5">
          <CartButton />

          <details className="relative lg:hidden">
            <summary className="cursor-pointer list-none text-xs font-semibold tracking-[0.12em] [&::-webkit-details-marker]:hidden">
              <span className="sr-only">Open navigation menu</span>
              <span aria-hidden="true">MENU</span>
            </summary>
            <Navigation             className="absolute right-0 top-full mt-4 flex min-w-48 flex-col gap-4 border border-ink/15 bg-paper p-5 shadow-lg shadow-black/10" />
          </details>
        </div>
      </div>
    </header>
  );
}
