import { NextRequest, NextResponse } from "next/server";
import { getSessionEmail } from "@/server/auth";
import { isRecord, jsonError, readString } from "@/server/http";
import {
  createInitialSuperadmin,
  isSuperadminSetupAvailable,
  SuperadminSetupError,
} from "@/server/superadmin-setup";

export async function POST(request: NextRequest) {
  try {
    if (!(await isSuperadminSetupAvailable())) {
      return jsonError("Initial superadmin setup is closed.", 404);
    }

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Setup details are invalid.", 400);
    }
    const setupSecret =
      isRecord(payload) && readString(payload.setupSecret, 256);
    if (!setupSecret) return jsonError("Enter the one-time setup key.", 400);

    const email = await getSessionEmail(request);
    if (!email) return jsonError("Verify the owner email before setup.", 401);
    const superadminEmail = await createInitialSuperadmin(email, setupSecret);
    return NextResponse.json({ email: superadminEmail }, { status: 201 });
  } catch (issue) {
    if (issue instanceof SuperadminSetupError) {
      return jsonError(issue.message, issue.status);
    }
    console.error("Initial superadmin setup failed", issue);
    return jsonError("Superadmin setup could not be completed.", 503);
  }
}
