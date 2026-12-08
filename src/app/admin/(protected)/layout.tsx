import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminNavigation } from "@/components/admin/admin-navigation";
import { AdminSignOut } from "@/components/admin/admin-sign-out";
import { BrandLogo } from "@/components/brand/brand-logo";
import { accountCookieName } from "@/server/auth";
import { getAdminEmailFromToken } from "@/server/admin-auth";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const email = await getAdminEmailFromToken(
    cookieStore.get(accountCookieName)?.value,
  );
  if (!email) redirect("/admin/login");

  return (
    <div className="admin-shell mx-auto w-full max-w-[1600px] bg-paper">
      <header className="border-b border-ink/20">
        <div className="mx-auto flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo className="h-11 max-w-[5.5rem]" />
            <div className="min-w-0">
              <p className="font-display text-xl font-bold uppercase tracking-[0.04em]">
                Admin
              </p>
              <p className="max-w-[240px] truncate font-mono text-[11px] text-ink/60 sm:max-w-none">
                {email}
              </p>
            </div>
          </div>
          <AdminSignOut />
        </div>
      </header>
      <div className="px-4 sm:px-6 lg:px-10">
        <AdminNavigation />
      </div>
      <div className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
        {children}
      </div>
    </div>
  );
}
