import { NextRequest, NextResponse } from "next/server";
import { accountCookieName, AuthError, verifySignInCode } from "@/server/auth";
import { isRecord, isValidEmail, jsonError, readString } from "@/server/http";

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  if (!isRecord(payload)) return jsonError("Sign-in details are invalid.", 400);
  const email = readString(payload.email, 320)?.toLowerCase();
  const code = readString(payload.code, 6);
  if (!email || !isValidEmail(email) || !code || !/^\d{6}$/.test(code)) {
    return jsonError("Enter the email address and six-digit code.", 400);
  }

  try {
    const session = await verifySignInCode(email, code);
    const response = NextResponse.json({ email: session.email });
    response.cookies.set(accountCookieName, session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: session.maxAge,
    });
    return response;
  } catch (issue) {
    if (issue instanceof AuthError) {
      return jsonError(issue.message, issue.status);
    }
    console.error("Sign-in code verification failed", issue);
    return jsonError("Sign-in could not be completed. Please try again.", 500);
  }
}
