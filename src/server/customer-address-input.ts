import "server-only";
import { isRecord, readString } from "@/server/http";
import { nigeriaStates } from "@/shared/config/delivery";
import type { CustomerAddressInput } from "@/shared/types/customer-address";

export function parseCustomerAddress(value: unknown): CustomerAddressInput | null {
  if (!isRecord(value)) return null;
  const label = readString(value.label, 60);
  const fullName = readString(value.fullName, 120);
  const phone = readString(value.phone, 32);
  const state = readString(value.state, 80);
  const city = readString(value.city, 120);
  const addressLine = readString(value.addressLine, 300);
  const postalCode = typeof value.postalCode === "string" && value.postalCode.length <= 32
    ? value.postalCode.trim()
    : null;
  const isDefault = value.isDefault;
  if (
    !label ||
    !fullName ||
    !phone ||
    !/^[+()\d.\-\s]{7,32}$/.test(phone) ||
    !state ||
    !nigeriaStates.includes(state as (typeof nigeriaStates)[number]) ||
    !city ||
    !addressLine ||
    postalCode === null ||
    typeof isDefault !== "boolean"
  ) {
    return null;
  }
  return {
    label,
    fullName,
    phone,
    state,
    city,
    addressLine,
    postalCode,
    isDefault,
  };
}
