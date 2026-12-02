import Link from "next/link";
import {
  CalendarClock, CheckCircle2, Eye, Flame, Heart, MessageSquare, Pencil, Plus, RotateCcw, Trash2, TrendingUp,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, DEALER_PLAN } from "@/lib/pricing";
import { photosOf, tier } from "@/lib/listings";
import { trendingIds } from "@/lib/trending";
import { dealerAllowance, stripeEnabled } from "@/lib/payments";
import { deleteListing, setListingStatus } from "@/app/actions/listings";
import { manageBilling } from "@/app/actions/checkout";
import { DealerBadge } from "@/components/Badges";
import ConfirmButton from "@/components/ConfirmButton";
import Sparkline from "@/components/Sparkline";

export const metadata = { title: "My listings" };
export const dynamic = "force-dynamic";

const DAY = 86_400_000;
const TABS = [
  ["all", "All"], ["active", "Active"], ["draft", "Drafts"], ["sold", "Sold"], ["expired", "Expired"],
] as const;
type Tab = (typeof TABS)[number][0];

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ saved?: string; tab?: string }> }) {
  const user = await requireUser("/dashboard");
  const sp = await searchParams;
  const now = new Date();
  const today = new Date(now.toISOString().slice(0, 10));
  const since30 = new Date(today.getTime() - 29 * DAY);

  const [listings, threads, stats, dealer, purchases, trending] = await Promise.all([
    db.listing.findMany({
      where: { sellerId: user.id, status: { not: "DELETED" } },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { savedBy: true, threads: true } } },
    }),
    db.thread.findMany({
      where: { sellerId: user.id },
      select: { id: true, listingId: true, updatedAt: true, _count: { select: { messages: { where: { readAt: null, senderId: { not: user.id } } } } } },
      orderBy: { updatedAt: "desc" },
    }),
    db.listingDailyStat.findMany({ where: { listing: { sellerId: user.id }, day: { gte: since30 } } }),
    dealerAllowance(user.id),
    db.purchase.findMany({ where: { userId: user.id, status: "PAID" }, orderBy: { paidAt: "desc" }, take: 10, include: { listing: true } }),
    trendingIds(),
  ]);

  const statusOf = (l: (typeof listings)[number]) =>
    l.status === "ACTIVE" && l.expiresAt && l.expiresAt <= now ? "EXPIRED" : l.status;
  const counts: Record<Tab, number> = { all: listings.length, active: 0, draft: 0, sold: 0, expired: 0 };
  for (const l of listings) {
    const st = statusOf(l).toLowerCase() as Tab;
    if (st in counts) counts[st]++;
  }
  const tab: Tab = (TABS.some(([k]) => k === sp.tab) ? sp.tab : "all") as Tab;
  const shown = tab === "all" ? listings : listings.filter((l) => statusOf(l).toLowerCase() === tab);

  // Per-listing numbers
  const dayKey = (d: Date) => d.toISOString().slice(0, 10);
  const last14 = Array.from({ length: 14 }, (_, i) => dayKey(new Date(today.getTime() - (13 - i) * DAY)));
  const viewsByListing = new Map<string, Map<string, number>>();
  for (const s of stats) {
    const m = viewsByListing.get(s.listingId) ?? new Map<string, number>();
    m.set(dayKey(s.day), s.views);
    viewsByListing.set(s.listingId, m);
  }
  const unreadByListing = new Map<string, { unread: number; threadId: string }>();
  for (const t of threads) {
    const cur = unreadByListing.get(t.listingId);
    unreadByListing.set(t.listingId, { unread: (cur?.unread ?? 0) + t._count.messages, threadId: cur?.threadId ?? t.id });
  }

  // Totals
  const views30 = stats.reduce((n, s) => n + s.views, 0);
  const saves = listings.reduce((n, l) => n + l._count.savedBy, 0);
  const inquiries = threads.length;
  const unread = threads.reduce((n, t) => n + t._count.messages, 0);

  const badge: Record<string, string> = {
    ACTIVE: "bg-green-100 text-green-800", DRAFT: "bg-black/10 text-black/70", EXPIRED: "bg-orange-100 text-orange-800",
    SOLD: "bg-blue-100 text-blue-800", REMOVED: "bg-red-100 text-red-800",
  };
  const label: Record<string, string> = { ACTIVE: "Active", DRAFT: "Draft", EXPIRED: "Expired", SOLD: "Sold", REMOVED: "Removed by admin" };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      {sp.saved && <p className="mb-4 flex items-center gap-2 rounded-lg bg-green-100 p-3 text-sm text-green-900"><CheckCircle2 className="h-5 w-5" aria-hidden />Changes saved.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="display text-4xl font-bold">My listings</h1>
        <Link href="/sell" className="btn-primary ml-auto"><Plus className="h-4 w-4" aria-hidden />New listing</Link>
      </div>

      {/* Summary */}
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { icon: Eye, label: "Views, last 30 days", value: views30.toLocaleString() },
          { icon: Heart, label: "Saves", value: saves.toLocaleString() },
          { icon: MessageSquare, label: "Buyer inquiries", value: inquiries.toLocaleString() },
          { icon: MessageSquare, label: "Unread messages", value: unread.toLocaleString(), href: unread ? "/messages" : undefined, alert: unread > 0 },
          { icon: TrendingUp, label: "Active listings", value: counts.active.toLocaleString() },
        ].map(({ icon: Icon, label, value, href, alert }) => {
          const body = (
            <>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-black/55"><Icon className="h-4 w-4" aria-hidden />{label}</p>
              <p className={`display mt-1 text-3xl font-extrabold tabular-nums ${alert ? "text-brand" : ""}`}>{value}</p>
            </>
          );
          const span = label === "Active listings" ? "col-span-2 lg:col-span-1" : ""; // 5th box: full width on phones
          return href
            ? <Link key={label} href={href} className={`card p-4 hover:border-brand ${span}`}>{body}</Link>
            : <div key={label} className={`card p-4 ${span}`}>{body}</div>;
        })}
      </div>

      {/* Dealer plan */}
      <div className="card mt-3 flex flex-wrap items-center gap-3 p-4 text-sm">
        {dealer.active ? (
          <>
            <DealerBadge dark />
            <span>{dealer.listingsLeft}/{DEALER_PLAN.listingsPerMonth} listings and {dealer.boostsLeft}/{DEALER_PLAN.freeBoostsPerMonth} free features left · renews {dealer.until?.toLocaleDateString()}</span>
            {stripeEnabled() && user.stripeCustomerId && (
              <form action={manageBilling} className="ml-auto"><button className="btn-ghost">Manage billing</button></form>
            )}
          </>
        ) : (
          <>
            <span>Selling more than a few trucks? The dealer plan includes {DEALER_PLAN.listingsPerMonth} listings a month for {money(DEALER_PLAN.cents)}.</span>
            <Link href="/dealers" className="ml-auto font-semibold text-brand underline">Learn more</Link>
          </>
        )}
      </div>

      {/* Tabs */}
      <nav aria-label="Filter listings" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {TABS.map(([k, name]) => (
          <Link key={k} href={k === "all" ? "/dashboard" : `/dashboard?tab=${k}`} aria-current={tab === k ? "page" : undefined}
            className={`flex-none whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium ${tab === k ? "border-navy bg-navy text-white" : "border-black/15 bg-white hover:bg-black/5"}`}>
            {name} <span className={tab === k ? "text-white/70" : "text-black/45"}>{counts[k]}</span>
          </Link>
        ))}
      </nav>

      {/* Listings */}
      <div className="mt-4 space-y-3">
        {shown.length === 0 && (
          <div className="card p-8 text-center text-black/60">
            {listings.length === 0 ? <>You haven&apos;t listed anything yet. <Link href="/sell" className="font-semibold text-brand underline">List your first truck</Link>.</> : "Nothing here."}
          </div>
        )}
        {shown.map((l) => {
          const st = statusOf(l);
          const hot = tier(l, now) === 1;
          const series = last14.map((d) => viewsByListing.get(l.id)?.get(d) ?? 0);
          const views14 = series.reduce((a, b) => a + b, 0);
          const daysLeft = l.expiresAt ? Math.ceil((l.expiresAt.getTime() - now.getTime()) / DAY) : null;
          const msgs = unreadByListing.get(l.id);
          return (
            <article key={l.id} className="card overflow-hidden">
              <div className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                <Link href={`/listing/${l.id}`} className="flex-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photosOf(l)[0] ?? ""} alt="" className="h-20 w-24 rounded-lg bg-black/10 object-cover sm:h-24 sm:w-32" />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded px-2 py-0.5 text-xs font-bold ${badge[st]}`}>{label[st] ?? st}</span>
                    {trending.has(l.id) && <span className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white"><TrendingUp className="h-3 w-3" aria-hidden />Trending: buyers are paying attention</span>}
                    {hot && <span className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white"><Flame className="h-3 w-3" aria-hidden />Hot until {l.featuredUntil?.toLocaleDateString()}</span>}
                  </div>
                  <Link href={`/listing/${l.id}`} className="mt-1 block truncate font-semibold hover:underline">{l.title}</Link>
                  <p className="text-sm text-black/60">{money(l.priceCents)} · {l.city}, {l.state}</p>
                </div>
              </div>

              {st !== "DRAFT" && (
                <dl className="grid grid-cols-2 gap-px border-t border-black/5 bg-black/5 sm:grid-cols-4">
                  <div className="bg-white p-3">
                    <dt className="flex items-center gap-1 text-xs text-black/55"><Eye className="h-3.5 w-3.5" aria-hidden />Views</dt>
                    <dd className="mt-0.5 flex items-end justify-between gap-2">
                      <span className="text-lg font-semibold tabular-nums">{l.views.toLocaleString()}</span>
                      <Sparkline values={series} label={`${views14} views in the last 14 days`} />
                    </dd>
                  </div>
                  <div className="bg-white p-3">
                    <dt className="flex items-center gap-1 text-xs text-black/55"><Heart className="h-3.5 w-3.5" aria-hidden />Saves</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums">{l._count.savedBy}</dd>
                  </div>
                  <div className="bg-white p-3">
                    <dt className="flex items-center gap-1 text-xs text-black/55"><MessageSquare className="h-3.5 w-3.5" aria-hidden />Inquiries</dt>
                    <dd className="mt-0.5 flex items-center gap-2 text-lg font-semibold tabular-nums">
                      {l._count.threads}
                      {msgs && msgs.unread > 0 && (
                        <Link href={`/messages/${msgs.threadId}`} className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{msgs.unread} new</Link>
                      )}
                    </dd>
                  </div>
                  <div className="bg-white p-3">
                    <dt className="flex items-center gap-1 text-xs text-black/55"><CalendarClock className="h-3.5 w-3.5" aria-hidden />{st === "ACTIVE" ? "Days left" : "Ended"}</dt>
                    <dd className={`mt-0.5 text-lg font-semibold tabular-nums ${st === "ACTIVE" && daysLeft !== null && daysLeft <= 3 ? "text-orange-700" : ""}`}>
                      {st === "ACTIVE" && daysLeft !== null ? daysLeft : l.expiresAt?.toLocaleDateString() ?? "—"}
                    </dd>
                  </div>
                </dl>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-black/5 p-3">
                <Link href={`/sell/${l.id}/edit`} className="btn-ghost"><Pencil className="h-4 w-4" aria-hidden />Edit</Link>
                {st === "DRAFT" && <Link href={`/sell/${l.id}/publish`} className="btn-primary">Publish</Link>}
                {st === "ACTIVE" && (
                  <Link href={`/listing/${l.id}#feature`} className="btn-primary"><Flame className="h-4 w-4" aria-hidden />{hot ? "Feature longer" : "Feature"}</Link>
                )}
                {(st === "ACTIVE" || st === "EXPIRED") && (
                  <Link href={`/sell/${l.id}/publish`} className="btn-ghost">{st === "EXPIRED" ? "Relist" : "Extend"}</Link>
                )}
                {st === "ACTIVE" && (
                  <form action={setListingStatus}>
                    <input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="SOLD" />
                    <button className="btn-ghost"><CheckCircle2 className="h-4 w-4" aria-hidden />Mark sold</button>
                  </form>
                )}
                {st === "SOLD" && (
                  <form action={setListingStatus}>
                    <input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="ACTIVE" />
                    <button className="btn-ghost"><RotateCcw className="h-4 w-4" aria-hidden />Not sold after all</button>
                  </form>
                )}
                {st !== "REMOVED" && (
                  <form action={deleteListing} className="sm:ml-auto">
                    <input type="hidden" name="id" value={l.id} />
                    <ConfirmButton label="Delete" confirmLabel="Yes, delete it" className="btn-ghost text-red-700"
                      icon={<Trash2 className="h-4 w-4" aria-hidden />} />
                  </form>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {purchases.length > 0 && (
        <section className="mt-10">
          <h2 className="display text-2xl font-bold">Recent payments</h2>
          <div className="card mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <tbody>
                {purchases.map((p) => (
                  <tr key={p.id} className="border-b border-black/5 last:border-0">
                    <td className="whitespace-nowrap p-3">{p.paidAt?.toLocaleDateString()}</td>
                    <td className="p-3">{p.kind === "LISTING" ? "Listing" : p.kind === "FEATURED" ? "Hot Listing feature" : p.kind === "UNLOCK" ? "Contact unlock" : "Dealer membership"}
                      {p.listing && <span className="text-black/50"> · {p.listing.title}</span>}</td>
                    <td className="whitespace-nowrap p-3 text-right font-medium tabular-nums">{money(p.amountCents, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
