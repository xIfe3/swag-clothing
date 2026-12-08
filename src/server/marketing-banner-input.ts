import "server-only";
import { isRecord, readString } from "@/server/http";
import { isStoreImageUrl } from "@/server/r2-storage";
import { isApprovedStaticImageUrl } from "@/shared/lib/approved-static-image";
import type { MarketingBannerStatus } from "@/shared/types/marketing-banner";

export interface MarketingBannerInput {
  id: string;
  title: string;
  body: string;
  imageUrl: string;
  linkUrl: string;
  linkLabel: string;
  status: MarketingBannerStatus;
  startsAt: string | null;
  endsAt: string | null;
}

function optionalDate(value: unknown) {
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 40) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function validLink(value: string) {
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) {
    return true;
  }
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function parseMarketingBanner(
  value: unknown,
  id: string,
): MarketingBannerInput | null {
  if (!isRecord(value)) return null;
  const title = readString(value.title, 120);
  const body = typeof value.body === "string" && value.body.length <= 500
    ? value.body.trim()
    : null;
  const imageUrl = typeof value.imageUrl === "string" && value.imageUrl.length <= 500
    ? value.imageUrl.trim()
    : null;
  const linkUrl = readString(value.linkUrl, 500);
  const linkLabel = readString(value.linkLabel, 60);
  const status = value.status;
  const startsAt = optionalDate(value.startsAt);
  const endsAt = optionalDate(value.endsAt);
  const validImage =
    imageUrl === "" ||
    (!!imageUrl &&
      (isStoreImageUrl(imageUrl) || isApprovedStaticImageUrl(imageUrl)));

  if (
    !/^[a-zA-Z0-9_-]{1,120}$/.test(id) ||
    !title ||
    body === null ||
    imageUrl === null ||
    !validImage ||
    !linkUrl ||
    !validLink(linkUrl) ||
    !linkLabel ||
    (status !== "draft" && status !== "published") ||
    startsAt === undefined ||
    endsAt === undefined ||
    (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt))
  ) {
    return null;
  }

  return {
    id,
    title,
    body,
    imageUrl,
    linkUrl,
    linkLabel,
    status: status as MarketingBannerStatus,
    startsAt,
    endsAt,
  };
}
