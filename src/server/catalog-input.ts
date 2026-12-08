import "server-only";
import type { GarmentSize, Product } from "@/features/catalog/types";
import { toKobo } from "@/shared/types/money";
import { isRecord, readString } from "@/server/http";
import { isStoreImageUrl } from "@/server/r2-storage";
import { isApprovedStaticImageUrl } from "@/shared/lib/approved-static-image";

const sizes: readonly GarmentSize[] = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
];

export interface AdminCatalogProduct extends Product {
  active: boolean;
}

export function parseAdminCatalogProduct(
  value: unknown,
): AdminCatalogProduct | null {
  if (!isRecord(value) || !isRecord(value.stockBySize)) return null;

  const imageUrls = value.imageUrls;
  if (
    !Array.isArray(imageUrls) ||
    imageUrls.length === 0 ||
    imageUrls.length > 8 ||
    !imageUrls.every(
      (image) =>
        typeof image === "string" &&
        image.length <= 500 &&
        (isStoreImageUrl(image) || isApprovedStaticImageUrl(image)),
    )
  ) {
    return null;
  }

  const stockBySize: Partial<Record<GarmentSize, number>> = {};
  for (const [size, count] of Object.entries(value.stockBySize)) {
    if (
      !sizes.includes(size as GarmentSize) ||
      typeof count !== "number" ||
      !Number.isSafeInteger(count) ||
      count < 0 ||
      count > 100_000
    ) {
      return null;
    }
    stockBySize[size as GarmentSize] = count;
  }

  const id = readString(value.id, 120);
  const slug = readString(value.slug, 120);
  const name = readString(value.name, 160);
  const sku = readString(value.sku, 120);
  const dropName = readString(value.dropName, 120);
  const category = readString(value.category, 80);
  const description = readString(value.description, 2000);
  const fit = readString(value.fit, 240);
  const material = readString(value.material, 240);
  const showInHomeOrbit =
    value.showInHomeOrbit === undefined ? true : value.showInHomeOrbit;
  const showInHomeArrivals =
    value.showInHomeArrivals === undefined ? true : value.showInHomeArrivals;
  if (
    !id ||
    !/^[a-zA-Z0-9_-]{1,120}$/.test(id) ||
    !slug ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    !name ||
    !sku ||
    !dropName ||
    !category ||
    !description ||
    !fit ||
    !material ||
    typeof value.dropNumber !== "number" ||
    !Number.isSafeInteger(value.dropNumber) ||
    value.dropNumber < 1 ||
    typeof value.priceKobo !== "number" ||
    !Number.isSafeInteger(value.priceKobo) ||
    value.priceKobo < 0 ||
    typeof showInHomeOrbit !== "boolean" ||
    typeof showInHomeArrivals !== "boolean" ||
    (value.active !== undefined && typeof value.active !== "boolean")
  ) {
    return null;
  }

  return {
    id,
    slug,
    name,
    sku,
    dropNumber: value.dropNumber,
    dropName,
    category,
    priceKobo: toKobo(value.priceKobo),
    description,
    fit,
    material,
    imageUrls,
    stockBySize,
    showInHomeOrbit,
    showInHomeArrivals,
    active: value.active !== false,
  };
}
