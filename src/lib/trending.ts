// "Trending": an organic badge for listings getting unusual attention (separate from the paid Hot feature).
// Score over the last 7 days: 1 per view, 5 per save, 10 per buyer inquiry. A listing trends when its
// score is at least MIN_SCORE and it's in the top 10% of live listings (never more than MAX_TRENDING).
import { db } from "./db";
import { liveWhere } from "./listings";

export const TRENDING_RULES = { days: 7, view: 1, save: 5, inquiry: 10, minScore: 20, topShare: 0.1, max: 12 };

let cache: { at: number; ids: string[] } | null = null;
const ttlMs = () => Number(process.env.TRENDING_CACHE_SECONDS ?? 600) * 1000; // recomputed at most every 10 minutes

export async function trendingIds(now = new Date()): Promise<Set<string>> {
  if (cache && Date.now() - cache.at < ttlMs()) return new Set(cache.ids);
  const r = TRENDING_RULES;
  const since = new Date(now.getTime() - r.days * 86_400_000);
  const sinceDay = new Date(since.toISOString().slice(0, 10));
  const [live, views, saves, inquiries] = await Promise.all([
    db.listing.findMany({ where: liveWhere(now), select: { id: true } }),
    db.listingDailyStat.groupBy({ by: ["listingId"], where: { day: { gte: sinceDay } }, _sum: { views: true } }),
    db.savedListing.groupBy({ by: ["listingId"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    db.thread.groupBy({ by: ["listingId"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
  ]);
  const score = new Map<string, number>();
  const add = (id: string, n: number) => score.set(id, (score.get(id) ?? 0) + n);
  views.forEach((v) => add(v.listingId, (v._sum.views ?? 0) * r.view));
  saves.forEach((s) => add(s.listingId, s._count._all * r.save));
  inquiries.forEach((t) => add(t.listingId, t._count._all * r.inquiry));

  const slots = Math.min(r.max, Math.max(1, Math.ceil(live.length * r.topShare)));
  const ids = live
    .map((l) => ({ id: l.id, s: score.get(l.id) ?? 0 }))
    .filter((x) => x.s >= r.minScore)
    .sort((a, b) => b.s - a.s)
    .slice(0, slots)
    .map((x) => x.id);
  cache = { at: Date.now(), ids };
  return new Set(ids);
}
