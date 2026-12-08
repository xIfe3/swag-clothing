export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}

export interface ContactService {
  submit(message: ContactMessage): Promise<void>;
}

export class ContactServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContactServiceError";
  }
}

export const contactService: ContactService = {
  async submit(message) {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message),
    });
    const result: unknown = await response.json().catch(() => null);
    if (response.ok) return;
    const error =
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
        ? result.error
        : "Your message could not be sent. Please try again.";
    throw new ContactServiceError(error);
  },
};
