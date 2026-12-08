import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/server/db";
import { verifyNewsletterUnsubscribeSignature } from "@/server/newsletter-unsubscribe";
import { isValidEmail, jsonError } from "@/server/http";

export async function GET(request: NextRequest) {
  const destination = new URL("/newsletter/unsubscribe", request.url);
  const email = request.nextUrl.searchParams.get("email");
  const signature = request.nextUrl.searchParams.get("signature");
  if (email) destination.searchParams.set("email", email);
  if (signature) destination.searchParams.set("signature", signature);
  return NextResponse.redirect(destination);
}

export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Unsubscribe request is invalid.", 400);
  }

  const emailValue =
    request.nextUrl.searchParams.get("email") ?? form.get("email");
  const signatureValue =
    request.nextUrl.searchParams.get("signature") ?? form.get("signature");
  if (
    typeof emailValue !== "string" ||
    typeof signatureValue !== "string" ||
    !isValidEmail(emailValue)
  ) {
    return jsonError("Unsubscribe link is invalid or expired.", 400);
  }

  let signatureIsValid: boolean;
  try {
    signatureIsValid = verifyNewsletterUnsubscribeSignature(
      emailValue,
      signatureValue,
    );
  } catch (issue) {
    console.error("Newsletter unsubscribe verification failed", issue);
    return jsonError("Unsubscribe service is unavailable.", 503);
  }
  if (!signatureIsValid) {
    return jsonError("Unsubscribe link is invalid or expired.", 400);
  }

  try {
    const sql = getDatabase();
    await sql`
      UPDATE newsletter_subscribers
      SET status = 'unsubscribed', updated_at = NOW()
      WHERE email = ${emailValue.trim().toLowerCase()}
    `;
  } catch (issue) {
    console.error("Newsletter subscriber could not be unsubscribed", issue);
    return jsonError("Unsubscribe could not be completed. Please try again.", 503);
  }

  if (form.get("List-Unsubscribe") === "One-Click") {
    return new NextResponse(null, { status: 204 });
  }

  const destination = new URL("/newsletter/unsubscribe?success=1", request.url);
  return NextResponse.redirect(destination, 303);
}
