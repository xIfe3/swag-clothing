import { connection, NextResponse } from "next/server";
import { getStoreSettings } from "@/server/store-settings";
import { jsonError } from "@/server/http";

export async function GET() {
  await connection();
  try {
    const settings = await getStoreSettings();
    return NextResponse.json({
      profile: settings.profile,
      deliveryFees: settings.deliveryFees,
      checkoutEnabled:
        settings.deliveryFees.approved && settings.policies.approved,
    });
  } catch (issue) {
    console.error("Public store settings could not be loaded", issue);
    return jsonError("Store settings are temporarily unavailable.", 503);
  }
}
