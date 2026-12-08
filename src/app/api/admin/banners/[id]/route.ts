import { NextRequest, NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/server/admin-auth";
import { jsonError } from "@/server/http";
import { parseMarketingBanner } from "@/server/marketing-banner-input";
import {
  deleteMarketingBanner,
  updateMarketingBanner,
} from "@/server/marketing-banners";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const adminEmail = await getAdminEmailFromRequest(request);
  if (!adminEmail) return jsonError("Admin access is required.", 401);
  const { id } = await context.params;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Banner details are invalid.", 400);
  }
  const banner = parseMarketingBanner(payload, id);
  if (!banner) return jsonError("Review the banner copy, image, link, and schedule.", 400);
  try {
    const updated = await updateMarketingBanner(banner);
    if (!updated) return jsonError("Banner was not found.", 404);
    return NextResponse.json({
      banner: updated,
    });
  } catch (issue) {
    console.error("Marketing banner could not be updated", issue);
    return jsonError("Marketing banner could not be saved.", 503);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const adminEmail = await getAdminEmailFromRequest(request);
  if (!adminEmail) return jsonError("Admin access is required.", 401);
  const { id } = await context.params;
  if (!/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
    return jsonError("Banner ID is invalid.", 400);
  }
  try {
    const deleted = await deleteMarketingBanner(id);
    if (!deleted) return jsonError("Banner was not found.", 404);
    return NextResponse.json({ deleted: deleted.id });
  } catch (issue) {
    console.error("Marketing banner could not be deleted", issue);
    return jsonError("Marketing banner could not be deleted.", 503);
  }
}
