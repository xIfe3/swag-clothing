import { NextRequest, NextResponse } from "next/server";
import { accountCookieName, deleteSession } from "@/server/auth";
import { jsonError } from "@/server/http";

export async function POST(request: NextRequest) {
  try {
    await deleteSession(request);
    const response = NextResponse.json({ signedOut: true });
    response.cookies.set(accountCookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (issue) {
    console.error("Account sign-out failed", issue);
    return jsonError("Sign-out could not be completed. Please try again.", 503);
  }
}
