import { NextRequest, NextResponse } from "next/server";
import { accountCookieName } from "@/server/auth";
import { AdminInviteError, acceptAdminInvitation } from "@/server/admin-invitations";
import { isRecord, jsonError, readString } from "@/server/http";

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Invitation details are invalid.", 400);
  }
  if (!isRecord(payload)) return jsonError("Invitation details are invalid.", 400);
  const token = readString(payload.token, 128);
  const code = readString(payload.code, 6);
  if (!token || !code || !/^[0-9]{6}$/.test(code)) {
    return jsonError("Enter the invitation link and six-digit email code.", 400);
  }

  try {
    const session = await acceptAdminInvitation(token, code);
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
    if (issue instanceof AdminInviteError) {
      return jsonError(issue.message, issue.status);
    }
    console.error("Admin invitation acceptance failed", issue);
    return jsonError("The invitation could not be accepted.", 503);
  }
}
