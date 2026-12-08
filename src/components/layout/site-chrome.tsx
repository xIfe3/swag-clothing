"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export function SiteChrome({
  children,
  storeName = "SWAG",
  logoUrl = "",
  brandStory = "",
  supportEmail = "",
  whatsappNumber = "",
}: {
  children: ReactNode;
  storeName?: string;
  logoUrl?: string;
  brandStory?: string;
  supportEmail?: string;
  whatsappNumber?: string;
}) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");

  return (
    <div
      className={`flex min-h-[100dvh] flex-1 flex-col ${
        isAdminRoute ? "" : "storefront-theme"
      }`}
    >
      {!isAdminRoute && (
        <a
          href="#main-content"
          className="sr-only z-50 bg-ink px-4 py-3 text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
      )}
      {!isAdminRoute && <SiteHeader storeName={storeName} logoUrl={logoUrl} />}
      <main id="main-content" className="flex-1">
        {children}
      </main>
      {!isAdminRoute && (
        <SiteFooter
          storeName={storeName}
          logoUrl={logoUrl}
          brandStory={brandStory}
          supportEmail={supportEmail}
          whatsappNumber={whatsappNumber}
        />
      )}
    </div>
  );
}
