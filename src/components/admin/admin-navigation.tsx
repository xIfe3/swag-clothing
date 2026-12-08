"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/products", label: "Products and stock" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/messages", label: "Customer email" },
  { href: "/admin/team", label: "Admin access" },
  { href: "/admin/banners", label: "Marketing banners" },
  { href: "/admin/settings", label: "Store settings" },
];

export function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin sections" className="border-b border-ink/20">
      <ul className="flex flex-wrap gap-x-3">
        {navigation.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-11 items-center border-b-2 px-2.5 text-sm transition-colors ${
                  isActive
                    ? "border-accent font-semibold text-ink"
                    : "border-transparent text-ink/65 hover:border-ink/30 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
