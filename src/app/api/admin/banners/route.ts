import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/server/admin-auth";
import { jsonError } from "@/server/http";
import { parseMarketingBanner } from "@/server/marketing-banner-input";
import {
  listAdminBanners,
  saveMarketingBanner,
} from "@/server/marketing-banners";

export async function GET(request: NextRequest) {
  const adminEmail = await getAdminEmailFromRequest(request);
  if (!adminEmail) return jsonError("Admin access is required.", 401);
  try {
    return NextResponse.json({ banners: await listAdminBanners() });
  } catch (issue) {
    console.error("Marketing banners could not be loaded", issue);
    return jsonError("Marketing banners could not be loaded.", 503);
  }
}

export async function POST(request: NextRequest) {
  const adminEmail = await getAdminEmailFromRequest(request);
  if (!adminEmail) return jsonError("Admin access is required.", 401);
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Banner details are invalid.", 400);
  }
  const banner = parseMarketingBanner(payload, randomUUID());
  if (!banner) return jsonError("Review the banner copy, image, link, and schedule.", 400);
  try {
    return NextResponse.json(
      { banner: await saveMarketingBanner(banner, adminEmail) },
      { status: 201 },
    );
  } catch (issue) {
    console.error("Marketing banner could not be created", issue);
    return jsonError("Marketing banner could not be saved.", 503);
  }
}
