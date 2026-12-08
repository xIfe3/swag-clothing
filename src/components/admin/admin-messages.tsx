"use client";

import { useEffect, useState, type FormEvent } from "react";

function readError(body: unknown, fallback: string) {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

export function AdminMessages() {
  const [activeSubscribers, setActiveSubscribers] = useState<number | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadAudience() {
      try {
        const response = await fetch("/api/admin/messages", {
          cache: "no-store",
        });
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            readError(result, "Subscriber count could not be loaded."),
          );
        }
        if (
          typeof result !== "object" ||
          result === null ||
          !("activeSubscribers" in result) ||
          typeof result.activeSubscribers !== "number"
        ) {
          throw new Error("The email audience service returned invalid data.");
        }
        if (active) setActiveSubscribers(result.activeSubscribers);
      } catch (issue) {
        if (active) {
          setError(
            issue instanceof Error
              ? issue.message
              : "Subscriber count could not be loaded.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void loadAudience();
    return () => {
      active = false;
    };
  }, []);

  async function sendCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (activeSubscribers === null || activeSubscribers === 0) {
      setError("There are no active newsletter subscribers to email.");
      return;
    }
    if (
      !window.confirm(
        `Send this email to ${activeSubscribers} active newsletter subscriber${activeSubscribers === 1 ? "" : "s"}?`,
      )
    ) {
      return;
    }

    setIsSending(true);
    try {
      const response = await fetch("/api/admin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, body }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          readError(result, "Email delivery could not be completed."),
        );
      }
      if (
        typeof result !== "object" ||
        result === null ||
        !("sent" in result) ||
        typeof result.sent !== "number"
      ) {
        throw new Error("The email service returned an unexpected result.");
      }
      setMessage(
        `Email accepted for ${result.sent} newsletter subscriber${result.sent === 1 ? "" : "s"}.`,
      );
    } catch (issue) {
      setError(
        issue instanceof Error
          ? issue.message
          : "Email delivery could not be completed.",
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-display text-4xl font-black uppercase">
          Customer email
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/75">
          Send a branded email to customers who actively signed up for the
          newsletter. People who only placed an order are not included.
        </p>
      </header>

      <section className="mb-8 border-y border-ink/20 py-5">
        <p className="font-mono text-sm uppercase tracking-wide">
          Active newsletter subscribers
        </p>
        <p className="mt-2 font-display text-4xl font-bold">
          {isLoading ? "Loading" : activeSubscribers ?? "Unavailable"}
        </p>
      </section>

      {error && (
        <p role="alert" className="mb-5 border-l-2 border-accent pl-3 text-sm">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mb-5 border-l-2 border-accent pl-3 text-sm">
          {message}
        </p>
      )}

      <form onSubmit={sendCampaign} className="max-w-3xl space-y-5">
        <label className="block text-sm font-medium">
          Email subject
          <input
            required
            maxLength={120}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
          />
        </label>
        <label className="block text-sm font-medium">
          Message
          <textarea
            required
            maxLength={5000}
            rows={10}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className="mt-2 w-full border border-ink/25 bg-transparent px-3 py-2 leading-6"
          />
          <span className="mt-2 block text-xs text-ink/65">
            Paragraph breaks are kept in the branded email. An unsubscribe link
            is added automatically.
          </span>
        </label>
        <button
          type="submit"
          disabled={
            isLoading ||
            isSending ||
            activeSubscribers === null ||
            activeSubscribers === 0
          }
          className="min-h-11 bg-ink px-5 text-sm font-semibold text-paper transition-transform active:translate-y-px disabled:opacity-50"
        >
          {isSending
            ? "Sending..."
            : `Send to ${activeSubscribers ?? "subscribers"}`}
        </button>
      </form>
    </div>
  );
}
