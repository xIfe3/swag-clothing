import { NextRequest, NextResponse } from "next/server";
import { getAdminContextFromRequest } from "@/server/admin-auth";
import {
  cancelAdminInvitation,
  disableAdminAccount,
} from "@/server/admin-invitations";
import { jsonError } from "@/server/http";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ email: string }> },
) {
  const admin = await getAdminContextFromRequest(request);
  if (!admin) return jsonError("Admin access is required.", 401);
  const { email: encodedEmail } = await context.params;
  const email = decodeURIComponent(encodedEmail).trim().toLowerCase();
  if (email === admin.email) {
    return jsonError("You cannot remove your own admin access.", 400);
  }

  try {
    const invitation = await cancelAdminInvitation(email);
    if (invitation) return NextResponse.json({ removed: invitation.email });
    if (admin.role !== "superadmin") {
      return jsonError("Only the superadmin can remove active admins.", 403);
    }
    const disabled = await disableAdminAccount(email);
    if (!disabled) return jsonError("Admin was not found.", 404);
    return NextResponse.json({ removed: disabled.email });
  } catch (issue) {
    console.error("Admin access removal failed", issue);
    return jsonError("Admin access could not be removed.", 503);
  }
}
