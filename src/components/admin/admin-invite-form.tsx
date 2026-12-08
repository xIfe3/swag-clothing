"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

function readError(body: unknown) {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : "The invitation could not be accepted.";
}

export function AdminInviteForm({ inviteToken }: { inviteToken: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function acceptInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/admin/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: inviteToken, code }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result));
      router.replace("/admin");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "The invitation could not be accepted.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={acceptInvite} className="max-w-md space-y-5">
      {!inviteToken && (
        <p role="alert" className="border-l-2 border-accent pl-3 text-sm">
          This invitation link is missing its access token. Open the full link from your email.
        </p>
      )}
      {error && (
        <p role="alert" className="border-l-2 border-accent pl-3 text-sm">
          {error}
        </p>
      )}
      <label className="block text-sm">
        Email verification code
        <input
          required
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="one-time-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          className="mt-2 min-h-12 w-full border border-ink/25 bg-transparent px-3 font-mono tracking-[0.3em]"
        />
      </label>
      <button
        type="submit"
        disabled={!inviteToken || isSubmitting}
        className="min-h-12 bg-ink px-5 text-sm font-semibold text-paper disabled:opacity-50"
      >
        {isSubmitting ? "Verifying invitation..." : "Accept invitation"}
      </button>
    </form>
  );
}
