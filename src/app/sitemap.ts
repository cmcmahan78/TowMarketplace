import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { liveWhere } from "@/lib/listings";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_URL || "https://towtruckmarket.com";
  const listings = await db.listing.findMany({ where: liveWhere(), select: { id: true, updatedAt: true } });
  return [
    { url: base }, { url: `${base}/browse` }, { url: `${base}/pricing` }, { url: `${base}/dealers` },
    ...listings.map((l) => ({ url: `${base}/listing/${l.id}`, lastModified: l.updatedAt })),
  ];
}
