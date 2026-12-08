import { NextRequest, NextResponse } from "next/server";
import {
  accountCookieName,
  getSessionEmailFromToken,
} from "@/server/auth";
import { jsonError } from "@/server/http";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(accountCookieName)?.value;
  try {
    const email = await getSessionEmailFromToken(token);
    if (!email) return jsonError("Sign in to continue.", 401);
    return NextResponse.json({ email });
  } catch (issue) {
    console.error("Account session lookup failed", issue);
    return jsonError("Account session is temporarily unavailable.", 503);
  }
}
