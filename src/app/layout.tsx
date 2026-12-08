import type { Metadata } from "next";
import { Barlow_Condensed, DM_Sans, IBM_Plex_Mono } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { SiteChrome } from "@/components/layout/site-chrome";
import { StoreProvider } from "@/components/providers/store-provider";
import { getStoreSettings } from "@/server/store-settings";
import "./globals.css";

const displayFont = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-swag-display",
  display: "swap",
});
const bodyFont = DM_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-swag-body",
  display: "swap",
});
const monoFont = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-swag-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SWAG | Drop Archive",
    template: "%s | SWAG",
  },
  description: "Independent Nigerian streetwear, released in numbered drops.",
};

async function StorefrontChrome({ children }: { children: ReactNode }) {
  const storeSettings = process.env.DATABASE_URL
    ? (await connection(), await getStoreSettings())
    : null;
  return (
    <SiteChrome
      storeName={storeSettings?.profile.name}
      logoUrl={storeSettings?.profile.logoUrl}
      brandStory={storeSettings?.profile.brandStory}
      supportEmail={
        storeSettings?.profile.supportEmail ||
        process.env.NEXT_PUBLIC_SUPPORT_EMAIL
      }
      whatsappNumber={
        storeSettings?.profile.whatsappNumber ||
        process.env.NEXT_PUBLIC_WHATSAPP_NUMBER
      }
    >
      {children}
    </SiteChrome>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en-NG"
      data-scroll-behavior="smooth"
      className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable}`}
    >
      <body className="flex min-h-[100dvh] flex-col">
        <StoreProvider>
          <Suspense
            fallback={
              <main
                id="main-content"
                aria-busy="true"
                className="mx-auto min-h-[60dvh] w-full flex-1 px-4 py-8 sm:px-6 lg:px-10"
              >
                <p role="status">Loading store...</p>
              </main>
            }
          >
            <StorefrontChrome>{children}</StorefrontChrome>
          </Suspense>
        </StoreProvider>
      </body>
    </html>
  );
}
