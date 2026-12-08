import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/server/db";
import { jsonError, isRecord, isValidEmail, readString } from "@/server/http";
import { sendEmail } from "@/server/resend";
import { getStoreSettings } from "@/server/store-settings";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  if (!isRecord(payload)) return jsonError("Message details are invalid.", 400);

  const name = readString(payload.name, 120);
  const email = readString(payload.email, 320)?.toLowerCase();
  const message = readString(payload.message, 5000);
  if (!name || !email || !isValidEmail(email) || !message) {
    return jsonError("Complete each field with valid information.", 400);
  }
  const idempotencyKey = `contact-${createHash("sha256")
    .update(`${email}\n${message}`)
    .digest("hex")}`;
  try {
    const storeSupportEmail = process.env.DATABASE_URL
      ? (await getStoreSettings()).profile.supportEmail
      : "";
    const supportEmail = storeSupportEmail || process.env.SUPPORT_EMAIL;
    if (!supportEmail) {
      return jsonError("The support inbox is not configured.", 503);
    }
    const text = `Name: ${name}\nEmail: ${email}\n\n${message}`;
    const html = `<p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>`;
    await sendEmail({
      to: supportEmail,
      subject: `Store contact from ${name}`,
      text,
      html,
      idempotencyKey,
    });
    const sql = getDatabase();
    await sql`
      INSERT INTO contact_messages (name, email, message, status, sent_at)
      VALUES (${name}, ${email}, ${message}, 'sent', NOW())
    `;
    return NextResponse.json({ sent: true });
  } catch (issue) {
    console.error("Contact message delivery failed", issue);
    return jsonError(
      issue instanceof Error && issue.message.includes("not configured")
        ? issue.message
        : "Your message could not be sent. Please try again.",
      issue instanceof Error && issue.message.includes("not configured") ? 503 : 502,
    );
  }
}
