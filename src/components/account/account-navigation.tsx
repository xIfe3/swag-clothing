import Link from "next/link";

type AccountSection = "account" | "orders" | "addresses" | "wishlist";

const sections: { id: AccountSection; label: string; href: string }[] = [
  { id: "account", label: "Account", href: "/account" },
  { id: "orders", label: "Orders", href: "/account/orders" },
  { id: "addresses", label: "Addresses", href: "/account/addresses" },
  { id: "wishlist", label: "Saved pieces", href: "/wishlist" },
];

export function AccountNavigation({ active }: { active: AccountSection }) {
  return (
    <nav aria-label="Customer account" className="mb-8 border-b border-ink/20">
      <ul className="flex flex-wrap gap-x-6">
        {sections.map((section) => (
          <li key={section.id}>
            <Link
              href={section.href}
              aria-current={active === section.id ? "page" : undefined}
              className={`inline-flex min-h-12 items-center border-b-2 px-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${
                active === section.id
                  ? "border-ink font-semibold text-ink"
                  : "border-transparent text-ink/65 hover:border-ink/30 hover:text-ink"
              }`}
            >
              {section.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
