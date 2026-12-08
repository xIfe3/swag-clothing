"use client";

import { useState, type FormEvent } from "react";
import {
  NewsletterError,
  newsletterService,
} from "@/features/newsletter/services/newsletter-service";

export function FooterNewsletterForm({
  idPrefix = "footer",
}: {
  idPrefix?: string;
}) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubscribed, setHasSubscribed] = useState(false);
  const emailId = `${idPrefix}-newsletter-email`;
  const messageId = `${idPrefix}-newsletter-message`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      await newsletterService.subscribe(email);
      setHasSubscribed(true);
      setMessage("You are subscribed. Watch your inbox for the next drop.");
    } catch (error) {
      setMessage(
        error instanceof NewsletterError
          ? error.message
          : "Signup could not be completed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5">
      <label
        htmlFor={emailId}
        className="mb-2 block text-xs font-medium"
      >
        Email address
      </label>
      <div className="flex border-b border-ink">
        <input
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          disabled={hasSubscribed || isSubmitting}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          aria-describedby={
            message ? messageId : undefined
          }
          className="min-h-12 min-w-0 flex-1 bg-transparent pr-3 text-sm placeholder:text-ink/55 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={hasSubscribed || isSubmitting}
          className="min-h-12 px-2 text-sm font-semibold underline underline-offset-4 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Joining..." : hasSubscribed ? "Joined" : "Join"}
        </button>
      </div>
      {message && (
        <p
          id={messageId}
          role={hasSubscribed ? "status" : "alert"}
          className={`mt-2 text-xs ${
            hasSubscribed
              ? "text-ink/75"
              : "border-l-2 border-accent pl-2 text-ink"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
