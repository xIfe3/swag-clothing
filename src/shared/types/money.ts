declare const koboBrand: unique symbol;

export type Kobo = number & { readonly [koboBrand]: true };

export function toKobo(amount: number): Kobo {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError("Kobo amounts must be non-negative safe integers.");
  }

  return amount as Kobo;
}
