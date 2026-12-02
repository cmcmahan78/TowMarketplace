import type { Listing, Prisma } from "@prisma/client";
import { db } from "./db";

export type Filters = {
  q?: string;
  category?: string;
  make?: string;
  bodyMake?: string;
  state?: string;
  minPrice?: number;
  maxPrice?: number;
  minYear?: number;
  maxYear?: number;
  maxMileage?: number;
  cdl?: "yes" | "no";
  condition?: string;
  trades?: boolean;
  sort?: "best" | "newest" | "price_asc" | "price_desc" | "year_desc" | "miles_asc";
  page?: number;
};

export const PAGE_SIZE = 24;

/** 2 = Top of Search, 1 = Hot listing (featured), 0 = regular. */
export function tier(l: Pick<Listing, "topUntil" | "featuredUntil">, now = new Date()) {
  if (l.topUntil && l.topUntil > now) return 2;
  if (l.featuredUntil && l.featuredUntil > now) return 1;
  return 0;
}

export function liveWhere(now = new Date()): Prisma.ListingWhereInput {
  return { status: "ACTIVE", expiresAt: { gt: now } };
}

export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const s = (k: string) => (typeof sp[k] === "string" && sp[k] ? (sp[k] as string).trim() : undefined);
  const n = (k: string) => {
    const v = s(k);
    const x = v ? Number(v.replace(/[,$]/g, "")) : NaN;
    return Number.isFinite(x) ? x : undefined;
  };
  return {
    q: s("q"), category: s("category"), make: s("make"), bodyMake: s("bodyMake"), state: s("state"),
    minPrice: n("minPrice"), maxPrice: n("maxPrice"), minYear: n("minYear"), maxYear: n("maxYear"),
    maxMileage: n("maxMileage"),
    cdl: s("cdl") === "yes" || s("cdl") === "no" ? (s("cdl") as "yes" | "no") : undefined,
    condition: s("condition"), trades: s("trades") === "1",
    sort: (s("sort") as Filters["sort"]) || "best",
    page: Math.max(1, n("page") ?? 1),
  };
}

export async function searchListings(f: Filters) {
  const now = new Date();
  const and: Prisma.ListingWhereInput[] = [liveWhere(now)];
  if (f.q) {
    for (const word of f.q.split(/\s+/).slice(0, 6)) {
      and.push({ OR: [
        { title: { contains: word } }, { description: { contains: word } },
        { make: { contains: word } }, { model: { contains: word } },
        { bodyMake: { contains: word } }, { city: { contains: word } },
      ] });
    }
  }
  if (f.category) and.push({ category: f.category });
  if (f.make) and.push({ make: f.make });
  if (f.bodyMake) and.push({ bodyMake: f.bodyMake });
  if (f.state) and.push({ state: f.state });
  if (f.condition) and.push({ condition: f.condition });
  if (f.trades) and.push({ openToTrades: true });
  if (f.cdl) and.push({ cdlRequired: f.cdl === "yes" });
  if (f.minPrice != null) and.push({ priceCents: { gte: Math.round(f.minPrice * 100) } });
  if (f.maxPrice != null) and.push({ priceCents: { lte: Math.round(f.maxPrice * 100) } });
  if (f.minYear != null) and.push({ year: { gte: f.minYear } });
  if (f.maxYear != null) and.push({ year: { lte: f.maxYear } });
  if (f.maxMileage != null) and.push({ mileage: { lte: f.maxMileage } });

  // Paid placement: Top of Search first, then Hot listings, then everything else,
  // with the chosen sort applied inside each tier. Sorted in app code so expired
  // boosts drop back automatically. (At large scale, move to a SQL CASE expression.)
  const rows = await db.listing.findMany({ where: { AND: and }, take: 2000 });
  const by: Record<NonNullable<Filters["sort"]>, (a: Listing, b: Listing) => number> = {
    best: (a, b) => +(b.publishedAt ?? b.createdAt) - +(a.publishedAt ?? a.createdAt),
    newest: (a, b) => +(b.publishedAt ?? b.createdAt) - +(a.publishedAt ?? a.createdAt),
    price_asc: (a, b) => a.priceCents - b.priceCents,
    price_desc: (a, b) => b.priceCents - a.priceCents,
    year_desc: (a, b) => (b.year ?? 0) - (a.year ?? 0),
    miles_asc: (a, b) => (a.mileage ?? 1e9) - (b.mileage ?? 1e9),
  };
  const cmp = by[f.sort ?? "best"] ?? by.best;
  rows.sort((a, b) => tier(b, now) - tier(a, now) || cmp(a, b));

  const page = f.page ?? 1;
  return {
    total: rows.length,
    page,
    pages: Math.max(1, Math.ceil(rows.length / PAGE_SIZE)),
    items: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  };
}

export function photosOf(l: Pick<Listing, "photos">): string[] {
  try {
    const v = JSON.parse(l.photos);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
