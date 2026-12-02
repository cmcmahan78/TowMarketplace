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

/** 1 = featured in Hot Listings (paid boost active), 0 = regular. */
export function tier(l: Pick<Listing, "featuredUntil">, now = new Date()) {
  return l.featuredUntil && l.featuredUntil > now ? 1 : 0;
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
        { title: { contains: word, mode: "insensitive" } }, { description: { contains: word, mode: "insensitive" } },
        { make: { contains: word, mode: "insensitive" } }, { model: { contains: word, mode: "insensitive" } },
        { bodyMake: { contains: word, mode: "insensitive" } }, { city: { contains: word, mode: "insensitive" } },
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

  // Paid placement (done in app code so expired boosts drop out automatically):
  // page 1 mixes Hot Listings in with regular ones, alternating featured / regular,
  // with featured listings filling at most half of page 1. When more featured
  // listings match than fit, they take turns hourly. Everything else follows the
  // buyer's chosen sort.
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
  const ordered = arrangeWithPaidSlots(rows, cmp, now);

  const page = f.page ?? 1;
  return {
    total: ordered.length,
    page,
    pages: Math.max(1, Math.ceil(ordered.length / PAGE_SIZE)),
    items: ordered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  };
}

export const PAID_SLOTS_PAGE_ONE = PAGE_SIZE / 2;

export function arrangeWithPaidSlots(rows: Listing[], cmp: (a: Listing, b: Listing) => number, now = new Date()) {
  // Take turns: each hour the line of boosted listings shifts by the number of open
  // spots, so when more match than fit, every one of them gets page-1 time.
  const hour = Math.floor(now.getTime() / 3_600_000);
  const paid = rotate(rows.filter((l) => tier(l, now) === 1), hour, PAID_SLOTS_PAGE_ONE);
  const onPageOne = paid.slice(0, PAID_SLOTS_PAGE_ONE);
  const overflow = paid.slice(PAID_SLOTS_PAGE_ONE);
  const regular = rows.filter((l) => tier(l, now) === 0).sort(cmp);

  // Page 1: alternate boosted / regular. Regular spots only take unboosted listings,
  // so overflow boosts can't crowd page 1 (unless there aren't enough regular ones).
  const out: Listing[] = [];
  let p = 0, r = 0, o = 0;
  while (out.length < PAGE_SIZE && (p < onPageOne.length || r < regular.length || o < overflow.length)) {
    const paidTurn = out.length % 2 === 0;
    if (paidTurn && p < onPageOne.length) out.push(onPageOne[p++]);
    else if (r < regular.length) out.push(regular[r++]);
    else if (p < onPageOne.length) out.push(onPageOne[p++]);
    else out.push(overflow[o++]);
  }
  // Later pages: leftover boosts rejoin regular listings in the buyer's sort order.
  return [...out, ...[...onPageOne.slice(p), ...overflow.slice(o), ...regular.slice(r)].sort(cmp)];
}

function rotate(items: Listing[], hour: number, spots: number) {
  if (items.length <= 1) return items;
  const line = [...items].sort((a, b) => (a.id < b.id ? -1 : 1));
  const start = (hour * spots) % line.length;
  return [...line.slice(start), ...line.slice(0, start)];
}

export function photosOf(l: Pick<Listing, "photos">): string[] {
  try {
    const v = JSON.parse(l.photos);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** IDs of listings the current user has saved (empty when logged out). */
export async function savedIds(userId: string | undefined | null): Promise<Set<string>> {
  if (!userId) return new Set();
  const rows = await db.savedListing.findMany({ where: { userId }, select: { listingId: true } });
  return new Set(rows.map((r) => r.listingId));
}
