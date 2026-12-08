import type { Kobo } from "@/shared/types/money";

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

export function formatNaira(amount: Kobo): string {
  return nairaFormatter.format(amount / 100);
}
