export interface NewsletterService {
  subscribe(email: string): Promise<void>;
}

export class NewsletterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NewsletterError";
  }
}

export const newsletterService: NewsletterService = {
  async subscribe(email) {
    const response = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const result: unknown = await response.json().catch(() => null);
    if (response.ok) return;
    const message =
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
        ? result.error
        : "Signup could not be completed. Please try again.";
    throw new NewsletterError(message);
  },
};
