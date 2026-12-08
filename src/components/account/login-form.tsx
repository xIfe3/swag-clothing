"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AccountServiceError, accountService } from "@/features/account/services/account-service";

export function LoginForm({ redirectTo = "/account" }: { redirectTo?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      if (!codeSent) {
        await accountService.requestCode(email);
        setCodeSent(true);
        setMessage("A six-digit sign-in code was sent to your email.");
        return;
      }
      await accountService.signIn(email, code);
      router.push(redirectTo);
      router.refresh();
    } catch (issue) {
      setError(
        issue instanceof AccountServiceError
          ? issue.message
          : "Sign-in could not be completed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-5">
      <div>
        <label htmlFor="login-email" className="mb-2 block text-sm">
          Email address
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          readOnly={codeSent}
          onChange={(event) => setEmail(event.target.value)}
          className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm"
        />
      </div>
      {codeSent && (
        <div>
          <label htmlFor="login-code" className="mb-2 block text-sm">
            Six-digit sign-in code
          </label>
          <input
            id="login-code"
            name="code"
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
      )}
      {message && (
        <p role="status" className="border-l-2 border-accent pl-3 text-sm">
          {message}
        </p>
      )}
      {!codeSent && redirectTo === "/account" && (
        <p className="text-sm leading-6 text-ink/65">
          Use the same email address you entered at checkout to see guest orders
          in your account.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="border-l-2 border-accent pl-3 text-sm"
        >
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className="min-h-12 w-full bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink disabled:cursor-wait disabled:opacity-60 sm:w-auto sm:min-w-56"
      >
        {isSubmitting
          ? codeSent
            ? "Verifying..."
            : "Sending code..."
          : codeSent
            ? "Verify and sign in"
            : "Email me a sign-in code"}
      </button>
      {codeSent && (
        <button
          type="button"
          onClick={() => {
            setCode("");
            setCodeSent(false);
            setMessage("");
          }}
          className="min-h-11 px-4 text-sm underline underline-offset-4"
        >
          Use a different email
        </button>
      )}
    </form>
  );
}
