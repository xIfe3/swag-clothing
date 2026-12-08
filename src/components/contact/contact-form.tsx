"use client";

import { useState, type FormEvent } from "react";
import {
  ContactServiceError,
  contactService,
} from "@/features/contact/services/contact-service";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [hasSubmitted, setHasSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage("");

    try {
      await contactService.submit({ name, email, message });
      setHasSubmitted(true);
      setStatusMessage("Message sent. The team will be in touch.");
    } catch (issue) {
      setStatusMessage(
        issue instanceof ContactServiceError
          ? issue.message
          : "Your message could not be saved. Please try again.",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="contact-name" className="mb-2 block text-sm">
          Name
        </label>
        <input
          id="contact-name"
          autoComplete="name"
          required
          value={name}
          disabled={hasSubmitted}
          onChange={(event) => setName(event.target.value)}
          className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm disabled:opacity-60"
        />
      </div>
      <div>
        <label htmlFor="contact-email" className="mb-2 block text-sm">
          Email address
        </label>
        <input
          id="contact-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          disabled={hasSubmitted}
          onChange={(event) => setEmail(event.target.value)}
          className="min-h-12 w-full border border-ink/25 bg-transparent px-3 text-sm disabled:opacity-60"
        />
      </div>
      <div>
        <label htmlFor="contact-message" className="mb-2 block text-sm">
          Message
        </label>
        <textarea
          id="contact-message"
          required
          rows={5}
          value={message}
          disabled={hasSubmitted}
          onChange={(event) => setMessage(event.target.value)}
          className="w-full border border-ink/25 bg-transparent p-3 text-sm disabled:opacity-60"
        />
      </div>
      {statusMessage && (
        <p
          role={hasSubmitted ? "status" : "alert"}
          className={`border-l-2 border-accent pl-3 text-sm ${
            hasSubmitted ? "text-ink/75" : "text-ink"
          }`}
        >
          {statusMessage}
        </p>
      )}
      <button
        type="submit"
        disabled={hasSubmitted}
        className="min-h-12 bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
      >
        {hasSubmitted ? "Message sent" : "Send message"}
      </button>
    </form>
  );
}
