import type { Metadata } from "next";
import { LoginForm } from "@/components/account/login-form";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Securely sign in to your SWAG account.",
};

export default function LoginPage() {
  return (
    <>
      <PageHeading
        title="Sign in"
        description="Enter your email and we will send a one-time sign-in code."
      />
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <LoginForm />
      </section>
    </>
  );
}
