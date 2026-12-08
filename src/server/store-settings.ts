import "server-only";
import { getDatabase } from "@/server/db";
import { getDefaultLegalPolicies } from "@/shared/content/legal-policies";
import type { StoreSettings } from "@/shared/types/store-settings";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function recordValue(value: unknown, key: string) {
  if (!isRecord(value) || !isRecord(value[key])) {
    throw new Error(`Store setting "${key}" is missing or invalid.`);
  }
  return value[key];
}

function readText(value: unknown, label: string) {
  if (typeof value !== "string") {
    throw new Error(`Store setting "${label}" must be text.`);
  }
  return value;
}

function readFee(value: unknown, label: string) {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 10_000_000
  ) {
    throw new Error(`Store setting "${label}" must be a whole NGN amount.`);
  }
  return value;
}

function readApproval(value: unknown, label: string) {
  if (typeof value !== "boolean") {
    throw new Error(`Store setting "${label}" must be true or false.`);
  }
  return value;
}

export function parseStoreSettings(
  rows: readonly { setting_key: string; setting_value: unknown }[],
): StoreSettings {
  const entries = new Map(rows.map((row) => [row.setting_key, row.setting_value]));
  const profile = recordValue(
    { store_profile: entries.get("store_profile") },
    "store_profile",
  );
  const fees = recordValue(
    { delivery_fees: entries.get("delivery_fees") },
    "delivery_fees",
  );
  const policies = recordValue(
    { store_policies: entries.get("store_policies") },
    "store_policies",
  );
  const profileName = readText(profile.name, "profile.name");
  const supportEmail = readText(profile.supportEmail, "profile.supportEmail");
  const whatsappNumber = readText(
    profile.whatsappNumber,
    "profile.whatsappNumber",
  );
  const privacy = readText(policies.privacy, "policies.privacy");
  const terms = readText(policies.terms, "policies.terms");
  const defaultPolicies = getDefaultLegalPolicies({
    name: profileName,
    supportEmail,
    whatsappNumber,
  });

  return {
    profile: {
      name: profileName,
      logoUrl: readText(profile.logoUrl ?? "", "profile.logoUrl"),
      brandStory: readText(profile.brandStory ?? "", "profile.brandStory"),
      supportEmail,
      whatsappNumber,
    },
    deliveryFees: {
      lagosNgn: readFee(fees.lagosNgn, "deliveryFees.lagosNgn"),
      otherNgn: readFee(fees.otherNgn, "deliveryFees.otherNgn"),
      approved: readApproval(fees.approved, "deliveryFees.approved"),
    },
    policies: {
      shippingReturns: readText(policies.shippingReturns, "policies.shippingReturns"),
      privacy: privacy.trim() ? privacy : defaultPolicies.privacy,
      terms: terms.trim() ? terms : defaultPolicies.terms,
      approved: readApproval(policies.approved, "policies.approved"),
    },
  };
}

export async function getStoreSettings() {
  const sql = getDatabase();
  const rows = await sql<{ setting_key: string; setting_value: unknown }[]>`
    SELECT setting_key, setting_value
    FROM store_settings
    WHERE setting_key IN ('store_profile', 'delivery_fees', 'store_policies')
  `;
  return parseStoreSettings(rows);
}

export async function saveStoreSettings(
  settings: StoreSettings,
  updatedBy: string,
) {
  const sql = getDatabase();
  await sql.begin(async (transaction) => {
    const values = [
      ["store_profile", settings.profile],
      ["delivery_fees", settings.deliveryFees],
      ["store_policies", settings.policies],
    ] as const;
    for (const [key, value] of values) {
      await transaction`
        INSERT INTO store_settings (setting_key, setting_value, updated_by)
        VALUES (${key}, ${transaction.json(value)}, ${updatedBy})
        ON CONFLICT (setting_key) DO UPDATE
        SET setting_value = EXCLUDED.setting_value,
            updated_by = EXCLUDED.updated_by,
            updated_at = NOW()
      `;
    }
  });
}

export function getDeliveryFeeNgn(state: string, settings: StoreSettings) {
  return state === "Lagos"
    ? settings.deliveryFees.lagosNgn
    : settings.deliveryFees.otherNgn;
}

