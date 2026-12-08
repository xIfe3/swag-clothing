import type { Metadata } from "next";
import { LoginForm } from "@/components/account/login-form";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = {
  title: "Admin sign in",
  description: "Sign in to the SWAG store administration area.",
};

export default function AdminLoginPage() {
  return (
    <>
      <PageHeading
        title="Admin sign in"
        description="Use your active admin email to receive a secure sign-in code."
      />
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <LoginForm redirectTo="/admin" />
      </section>
    </>
  );
}
