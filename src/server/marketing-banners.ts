import "server-only";
import { getDatabase } from "@/server/db";
import type { MarketingBanner } from "@/shared/types/marketing-banner";

interface BannerRow {
  id: string;
  title: string;
  body: string;
  image_url: string;
  link_url: string;
  link_label: string;
  status: "draft" | "published";
  starts_at: Date | null;
  ends_at: Date | null;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

function mapBanner(row: BannerRow): MarketingBanner {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    imageUrl: row.image_url,
    linkUrl: row.link_url,
    linkLabel: row.link_label,
    status: row.status,
    startsAt: row.starts_at?.toISOString() ?? null,
    endsAt: row.ends_at?.toISOString() ?? null,
    createdBy: row.created_by,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

const bannerColumns = `id, title, body, image_url, link_url, link_label,
  status, starts_at, ends_at, created_by, created_at, updated_at`;

export async function listAdminBanners() {
  const sql = getDatabase();
  const rows = await sql<BannerRow[]>`
    SELECT ${sql.unsafe(bannerColumns)}
    FROM store_banners
    ORDER BY updated_at DESC
    LIMIT 100
  `;
  return rows.map(mapBanner);
}

export async function listPublishedBanners() {
  if (!process.env.DATABASE_URL) return [];
  const sql = getDatabase();
  const rows = await sql<BannerRow[]>`
    SELECT ${sql.unsafe(bannerColumns)}
    FROM store_banners
    WHERE status = 'published'
      AND (starts_at IS NULL OR starts_at <= NOW())
      AND (ends_at IS NULL OR ends_at > NOW())
    ORDER BY updated_at DESC
    LIMIT 6
  `;
  return rows.map(mapBanner);
}

export async function saveMarketingBanner(
  banner: Omit<MarketingBanner, "createdAt" | "updatedAt" | "createdBy">,
  createdBy: string,
) {
  const sql = getDatabase();
  const rows = await sql<BannerRow[]>`
    INSERT INTO store_banners (
      id, title, body, image_url, link_url, link_label, status,
      starts_at, ends_at, created_by
    )
    VALUES (
      ${banner.id}, ${banner.title}, ${banner.body}, ${banner.imageUrl},
      ${banner.linkUrl}, ${banner.linkLabel}, ${banner.status},
      ${banner.startsAt}, ${banner.endsAt}, ${createdBy}
    )
    RETURNING ${sql.unsafe(bannerColumns)}
  `;
  if (!rows[0]) throw new Error("Banner could not be created.");
  return mapBanner(rows[0]);
}

export async function updateMarketingBanner(
  banner: Omit<MarketingBanner, "createdAt" | "updatedAt" | "createdBy">,
) {
  const sql = getDatabase();
  const rows = await sql<BannerRow[]>`
    UPDATE store_banners
    SET title = ${banner.title},
        body = ${banner.body},
        image_url = ${banner.imageUrl},
        link_url = ${banner.linkUrl},
        link_label = ${banner.linkLabel},
        status = ${banner.status},
        starts_at = ${banner.startsAt},
        ends_at = ${banner.endsAt},
        updated_at = NOW()
    WHERE id = ${banner.id}
    RETURNING ${sql.unsafe(bannerColumns)}
  `;
  return rows[0] ? mapBanner(rows[0]) : null;
}

export async function deleteMarketingBanner(id: string) {
  const sql = getDatabase();
  const rows = await sql<{ id: string }[]>`
    DELETE FROM store_banners WHERE id = ${id} RETURNING id
  `;
  return rows[0] ?? null;
}
