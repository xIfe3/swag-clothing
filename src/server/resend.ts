import "server-only";
import { buildBrandedEmail } from "@/server/email-template";

interface ResendResponse {
  id?: string;
  message?: string;
  error?: {
    message?: string;
  };
}

export class ResendRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ResendRequestError";
  }
}

async function resendRequest(
  path: string,
  body: unknown,
  idempotencyKey?: string,
) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured.");

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  const response = await fetch(`https://api.resend.com${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const result = (await response.json().catch(() => null)) as
    | ResendResponse
    | null;
  if (!response.ok) {
    throw new ResendRequestError(
      result?.error?.message ?? `Resend request failed (${response.status}).`,
      response.status,
    );
  }
  return result;
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
  idempotencyKey?: string;
}) {
  const from = process.env.RESEND_FROM_EMAIL;
  if (!from) throw new Error("RESEND_FROM_EMAIL is not configured.");
  const email = buildBrandedEmail(input);
  return resendRequest(
    "/emails",
    {
      from,
      to: [input.to],
      subject: input.subject,
      text: email.text,
      html: email.html,
    },
    input.idempotencyKey,
  );
}

export async function sendMarketingEmailBatch(
  messages: readonly {
    to: string;
    subject: string;
    text: string;
    html: string;
    unsubscribeUrl: string;
  }[],
) {
  const from = process.env.RESEND_FROM_EMAIL;
  if (!from) throw new Error("RESEND_FROM_EMAIL is not configured.");
  if (messages.length < 1 || messages.length > 100) {
    throw new Error("Email batches must contain between 1 and 100 messages.");
  }
  const emails = messages.map((message) => {
    const branded = buildBrandedEmail(message);
    return {
      from,
      to: [message.to],
      subject: message.subject,
      text: branded.text,
      html: branded.html,
      headers: {
        "List-Unsubscribe": `<${message.unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    };
  });
  return resendRequest("/emails/batch", emails);
}

export async function createResendContact(email: string) {
  return resendRequest("/contacts", {
    email,
    unsubscribed: false,
  });
}
