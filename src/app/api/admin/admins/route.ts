import { NextRequest, NextResponse } from "next/server";
import { getAdminContextFromRequest } from "@/server/admin-auth";
import {
  AdminInviteError,
  createAdminInvitation,
  listAdminAccess,
} from "@/server/admin-invitations";
import { isRecord, isValidEmail, jsonError, readString } from "@/server/http";

export async function GET(request: NextRequest) {
  const admin = await getAdminContextFromRequest(request);
  if (!admin) return jsonError("Admin access is required.", 401);
  try {
    return NextResponse.json({
      currentAdmin: admin,
      ...(await listAdminAccess()),
    });
  } catch (issue) {
    console.error("Admin access list failed", issue);
    return jsonError("Admin access could not be loaded.", 503);
  }
}

export async function POST(request: NextRequest) {
  const admin = await getAdminContextFromRequest(request);
  if (!admin) return jsonError("Admin access is required.", 401);
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  const email = isRecord(payload) && readString(payload.email, 320)?.toLowerCase();
  if (!email || !isValidEmail(email)) {
    return jsonError("Enter a valid admin email address.", 400);
  }

  try {
    const invitation = await createAdminInvitation(email, admin.email);
    return NextResponse.json({ invitation }, { status: 201 });
  } catch (issue) {
    if (issue instanceof AdminInviteError) {
      return jsonError(issue.message, issue.status);
    }
    console.error("Admin invitation failed", issue);
    return jsonError("The invitation could not be created.", 503);
  }
}
