export type MarketingBannerStatus = "draft" | "published";

export interface MarketingBanner {
  id: string;
  title: string;
  body: string;
  imageUrl: string;
  linkUrl: string;
  linkLabel: string;
  status: MarketingBannerStatus;
  startsAt: string | null;
  endsAt: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
