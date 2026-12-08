"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { accountService } from "@/features/account/services/account-service";

type SetupStep = "email" | "code" | "setup";

async function readError(response: Response, fallback: string) {
  const result: unknown = await response.json().catch(() => null);
  if (
    typeof result === "object" &&
    result !== null &&
    "error" in result &&
    typeof result.error === "string"
  ) {
    return result.error;
  }
  return fallback;
}

export function SuperadminSetupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [step, setStep] = useState<SetupStep>("email");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      if (step === "email") {
        await accountService.requestCode(email);
        setStep("code");
        setMessage("A six-digit verification code was sent to that email.");
        return;
      }

      if (step === "code") {
        await accountService.signIn(email, code);
        setStep("setup");
        setMessage("Email verified. Enter the one-time setup key.");
        return;
      }

      const response = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ setupSecret }),
      });
      if (!response.ok) {
        throw new Error(
          await readError(response, "Superadmin setup could not be completed."),
        );
      }
      setSetupSecret("");
      router.replace("/admin");
      router.refresh();
    } catch (issue) {
      setError(
        issue instanceof Error
          ? issue.message
          : "Superadmin setup could not be completed.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-5">
      {step === "email" && (
        <div>
          <label htmlFor="superadmin-email" className="mb-2 block text-sm">
            Owner email address
          </label>
          <input
            id="superadmin-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm"
          />
        </div>
      )}
      {step === "code" && (
        <>
          <p className="text-sm">Verification code sent to {email}.</p>
          <div>
            <label htmlFor="superadmin-code" className="mb-2 block text-sm">
              Six-digit verification code
            </label>
            <input
              id="superadmin-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              className="min-h-12 w-full border border-ink/25 bg-transparent px-3 font-mono text-sm tracking-[0.3em]"
            />
          </div>
        </>
      )}
      {step === "setup" && (
        <>
          <p className="text-sm">Verified owner: {email}</p>
          <div>
            <label htmlFor="superadmin-setup-secret" className="mb-2 block text-sm">
              One-time setup key
            </label>
            <input
              id="superadmin-setup-secret"
              type="password"
              autoComplete="off"
              minLength={32}
              required
              value={setupSecret}
              onChange={(event) => setSetupSecret(event.target.value)}
              className="min-h-12 w-full border border-ink/25 bg-transparent px-3 font-mono text-sm"
            />
            <p className="mt-2 text-sm text-ink/65">
              Use the value configured as SUPERADMIN_SETUP_SECRET on the server.
            </p>
          </div>
        </>
      )}
      {message && (
        <p role="status" className="border-l-2 border-accent pl-3 text-sm">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="border-l-2 border-accent pl-3 text-sm">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className="min-h-12 w-full bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink disabled:cursor-wait disabled:opacity-60 sm:w-auto sm:min-w-56"
      >
        {isSubmitting
          ? "Please wait..."
          : step === "email"
            ? "Send verification code"
            : step === "code"
              ? "Verify owner email"
              : "Create superadmin account"}
      </button>
      {step !== "email" && (
        <button
          type="button"
          onClick={() => {
            setCode("");
            setSetupSecret("");
            setStep("email");
            setMessage("");
            setError("");
          }}
          className="min-h-11 px-4 text-sm underline underline-offset-4"
        >
          Start again
        </button>
      )}
    </form>
  );
}
