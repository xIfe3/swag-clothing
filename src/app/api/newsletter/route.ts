import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/server/db";
import { jsonError, isRecord, isValidEmail, readString } from "@/server/http";
import { createResendContact, ResendRequestError } from "@/server/resend";

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  const email =
    isRecord(payload) && readString(payload.email, 320)?.toLowerCase();
  if (!email || !isValidEmail(email)) {
    return jsonError("Enter a valid email address.", 400);
  }

  try {
    const sql = getDatabase();
    const existing = await sql<{ status: string }[]>`
      SELECT status FROM newsletter_subscribers
      WHERE email = ${email}
      LIMIT 1
    `;
    if (existing[0]?.status === "active") {
      return jsonError("This email is already subscribed.", 409);
    }

    await sql`
      INSERT INTO newsletter_subscribers (email, status)
      VALUES (${email}, 'pending')
      ON CONFLICT (email) DO UPDATE
      SET updated_at = NOW()
    `;
    try {
      await createResendContact(email);
    } catch (issue) {
      if (
        !(issue instanceof ResendRequestError) ||
        issue.status !== 409 ||
        !issue.message.toLowerCase().includes("already")
      ) {
        throw issue;
      }
    }
    await sql`
      UPDATE newsletter_subscribers
      SET status = 'active', updated_at = NOW()
      WHERE email = ${email}
    `;
    return NextResponse.json({ subscribed: true });
  } catch (issue) {
    console.error("Newsletter signup failed", issue);
    return jsonError(
      issue instanceof Error && issue.message.includes("not configured")
        ? issue.message
        : "Signup could not be completed. Please try again.",
      issue instanceof Error && issue.message.includes("not configured") ? 503 : 502,
    );
  }
}
