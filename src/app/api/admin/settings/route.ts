import { NextRequest, NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/server/admin-auth";
import { isRecord, isValidEmail, jsonError, readString } from "@/server/http";
import { isStoreImageUrl } from "@/server/r2-storage";
import { isApprovedStaticImageUrl } from "@/shared/lib/approved-static-image";
import {
  getStoreSettings,
  saveStoreSettings,
} from "@/server/store-settings";
import type { StoreSettings } from "@/shared/types/store-settings";

function optionalText(value: unknown, maximum: number) {
  return typeof value === "string" && value.trim().length <= maximum
    ? value.trim()
    : null;
}

function parseSettings(value: unknown): StoreSettings | null {
  if (
    !isRecord(value) ||
    !isRecord(value.profile) ||
    !isRecord(value.deliveryFees) ||
    !isRecord(value.policies)
  ) {
    return null;
  }
  const name = readString(value.profile.name, 80);
  const logoUrl = optionalText(value.profile.logoUrl, 500);
  const brandStory = optionalText(value.profile.brandStory, 3000);
  const supportEmail = optionalText(value.profile.supportEmail, 320);
  const whatsappNumber = optionalText(value.profile.whatsappNumber, 32);
  const lagosNgn = value.deliveryFees.lagosNgn;
  const otherNgn = value.deliveryFees.otherNgn;
  const deliveryApproved = value.deliveryFees.approved;
  const shippingReturns = optionalText(value.policies.shippingReturns, 20_000);
  const privacy = optionalText(value.policies.privacy, 20_000);
  const terms = optionalText(value.policies.terms, 20_000);
  const policiesApproved = value.policies.approved;
  const validLogo =
    logoUrl === "" ||
    (typeof logoUrl === "string" &&
      (isStoreImageUrl(logoUrl) || isApprovedStaticImageUrl(logoUrl)));

  if (
    !name ||
    logoUrl === null ||
    brandStory === null ||
    !validLogo ||
    supportEmail === null ||
    (supportEmail !== "" && !isValidEmail(supportEmail)) ||
    whatsappNumber === null ||
    (whatsappNumber !== "" && !/^[+()\d.\-\s]{7,32}$/.test(whatsappNumber)) ||
    typeof lagosNgn !== "number" ||
    !Number.isSafeInteger(lagosNgn) ||
    lagosNgn < 0 ||
    lagosNgn > 10_000_000 ||
    typeof otherNgn !== "number" ||
    !Number.isSafeInteger(otherNgn) ||
    otherNgn < 0 ||
    otherNgn > 10_000_000 ||
    typeof deliveryApproved !== "boolean" ||
    shippingReturns === null ||
    privacy === null ||
    terms === null ||
    typeof policiesApproved !== "boolean" ||
    (policiesApproved &&
      (!shippingReturns.trim() || !privacy.trim() || !terms.trim()))
  ) {
    return null;
  }

  return {
    profile: { name, logoUrl, brandStory, supportEmail, whatsappNumber },
    deliveryFees: {
      lagosNgn,
      otherNgn,
      approved: deliveryApproved,
    },
    policies: {
      shippingReturns,
      privacy,
      terms,
      approved: policiesApproved,
    },
  };
}

export async function GET(request: NextRequest) {
  const adminEmail = await getAdminEmailFromRequest(request);
  if (!adminEmail) return jsonError("Admin access is required.", 401);

  try {
    return NextResponse.json({ settings: await getStoreSettings() });
  } catch (issue) {
    console.error("Admin store settings lookup failed", issue);
    return jsonError("Store settings could not be loaded.", 503);
  }
}

export async function PATCH(request: NextRequest) {
  const adminEmail = await getAdminEmailFromRequest(request);
  if (!adminEmail) return jsonError("Admin access is required.", 401);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  const settings = parseSettings(payload);
  if (!settings) {
    return jsonError("Review the store details, delivery fees, and policy text.", 400);
  }
  if (
    settings.deliveryFees.approved &&
    (settings.deliveryFees.lagosNgn < 0 || settings.deliveryFees.otherNgn < 0)
  ) {
    return jsonError("Approved delivery fees must be valid NGN amounts.", 400);
  }

  try {
    await saveStoreSettings(settings, adminEmail);
    return NextResponse.json({ settings });
  } catch (issue) {
    console.error("Admin store settings update failed", issue);
    return jsonError("Store settings could not be saved.", 503);
  }
}
