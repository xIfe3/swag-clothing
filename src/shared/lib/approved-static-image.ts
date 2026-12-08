import { productImageAssets } from "@/features/catalog/data/product-image-assets";

const approvedStaticImages = new Set([
  "/brand/swag-district-logo.webp",
  ...productImageAssets.map((asset) => asset.url),
]);

export function isApprovedStaticImageUrl(value: string) {
  return approvedStaticImages.has(value);
}
