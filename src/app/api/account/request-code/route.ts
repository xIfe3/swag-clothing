import { NextRequest, NextResponse } from "next/server";
import { AuthError, requestSignInCode } from "@/server/auth";
import { isRecord, isValidEmail, jsonError, readString } from "@/server/http";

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
    await requestSignInCode(email);
    return NextResponse.json({ sent: true });
  } catch (issue) {
    if (issue instanceof AuthError) {
      return jsonError(issue.message, issue.status);
    }
    console.error("Sign-in code request failed", issue);
    return jsonError("A sign-in code could not be sent. Please try again.", 502);
  }
}
