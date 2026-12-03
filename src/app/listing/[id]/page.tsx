import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { currentUser, isAdmin } from "@/lib/auth";
import { photosOf, savedIds, tier } from "@/lib/listings";
import { BOOSTS, UNLOCK_CENTS, money } from "@/lib/pricing";
import { categoryName } from "@/lib/catalog";
import { buyBoost, unlockContact } from "@/app/actions/checkout";
import { setListingStatus } from "@/app/actions/listings";
import Gallery from "@/components/Gallery";
import SaveButton from "@/components/SaveButton";
import ViewBeacon from "@/components/ViewBeacon";
import ReportListing from "@/components/ReportListing";
import { CheckCircle2, Flame, MapPin, MessageSquare, Phone } from "lucide-react";
import { DealerBadge, HotBadge, TrendingBadge } from "@/components/Badges";
import { trendingIds } from "@/lib/trending";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await db.listing.findUnique({ where: { id: (await params).id } });
  if (!l) return {};
  return {
    title: `${l.title} — ${money(l.priceCents)}`,
    description: l.description.slice(0, 160),
    openGraph: { images: photosOf(l).slice(0, 1) },
  };
}

export default async function ListingPage({ params, searchParams }: P) {
  const { id } = await params;
  const sp = await searchParams;
  const [l, user] = await Promise.all([
    db.listing.findUnique({ where: { id }, include: { seller: true } }),
    currentUser(),
  ]);
  if (!l) notFound();
  const owner = user?.id === l.sellerId;
  const admin = isAdmin(user?.email);
  const live = l.status === "ACTIVE" && !!l.expiresAt && l.expiresAt > new Date();
  if (!live && !owner && !admin) notFound();
  if (l.status === "DELETED" && !admin) notFound();

  const thread = user && !owner
    ? await db.thread.findUnique({ where: { listingId_buyerId: { listingId: id, buyerId: user.id } } })
    : null;
  const t = tier(l);
  const [isSaved, isTrending] = await Promise.all([savedIds(user?.id).then((s) => s.has(l.id)), trendingIds().then((s) => s.has(l.id))]);

  const specs: [string, string | null | undefined][] = [
    ["Category", categoryName(l.category)],
    ["Year", l.year?.toString()],
    ["Chassis", [l.make, l.model].filter(Boolean).join(" ") || null],
    ["Mileage", l.mileage != null ? `${l.mileage.toLocaleString()} mi` : null],
    ["Engine", l.engine],
    ["Transmission", l.transmission],
    ["Drivetrain", l.drivetrain],
    ["Fuel", l.fuel],
    ["GVWR", l.gvwr ? `${l.gvwr.toLocaleString()} lb` : null],
    ["CDL", l.cdlRequired == null ? null : l.cdlRequired ? "Required" : "Not required"],
    ["Body / bed make", l.bodyMake],
    ["Bed length", l.bedLengthFt ? `${l.bedLengthFt} ft` : null],
    ["Tow / boom capacity", l.towCapacityLbs ? `${l.towCapacityLbs.toLocaleString()} lb` : null],
    ["Wheel-lift rating", l.wheelLiftLbs ? `${l.wheelLiftLbs.toLocaleString()} lb` : null],
    ["Condition", { NEW: "New", USED: "Used", FOR_PARTS: "For parts / project" }[l.condition] ?? l.condition],
    ["Trades", l.openToTrades ? "Open to trades" : "No trades"],
  ];

  const summary = (
    <>
      {(t >= 1 || l.isDealer || isTrending) && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {t >= 1 && <HotBadge label="Hot listing" />}
          {isTrending && <TrendingBadge />}
          {l.isDealer && <DealerBadge dark />}
        </div>
      )}
      <h1 className="text-xl font-bold leading-tight sm:text-2xl">{l.title}</h1>
      <p className="display mt-1 text-4xl font-extrabold">{money(l.priceCents)}</p>
      <p className="mt-1 flex items-center gap-1 text-sm text-black/60"><MapPin className="h-4 w-4" aria-hidden />{l.city}, {l.state}{l.zip ? ` ${l.zip}` : ""}</p>
    </>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-8 pt-0 sm:pt-8">
      {live && !owner && <ViewBeacon listingId={l.id} />}
      {sp.published && <p className="mb-4 flex items-center gap-2 rounded-lg bg-green-100 p-3 text-sm font-medium text-green-900"><CheckCircle2 className="h-5 w-5" aria-hidden />Your listing is live!</p>}
      {sp.boosted && <p className="mb-4 flex items-center gap-2 rounded-lg bg-blue-100 p-3 text-sm font-medium text-blue-900"><Flame className="h-5 w-5" aria-hidden />Featured in Hot Listings. Your listing is now on the home page and the first page of search.</p>}
      {!live && (
        <p className="mb-4 rounded-lg bg-black/5 p-3 text-sm">
          This listing is <b>{l.status === "ACTIVE" ? "EXPIRED" : l.status}</b> and not visible to buyers.
          {owner && (l.status === "DRAFT" || l.status === "ACTIVE") && <> <Link className="font-semibold underline" href={`/sell/${l.id}/publish`}>Publish it now</Link></>}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:gap-8">
        <div>
          <Gallery photos={photosOf(l)} title={l.title} />
          <div className="mt-4 lg:hidden">
            {summary}
            {owner && <p className="mt-3 rounded-lg bg-black/5 p-3 text-sm">This is your listing · {l.views} views</p>}
          </div>
          <section className="card mt-6 p-5">
            <h2 className="display text-2xl font-bold">Spec sheet</h2>
            <dl className="mt-3 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              {specs.filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-black/5 py-2 text-sm">
                  <dt className="text-black/55">{k}</dt><dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="card mt-6 p-5">
            <h2 className="display text-2xl font-bold">Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-black/80">{l.description}</p>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:h-fit">
          <div className="card relative hidden p-5 lg:block">
            {!owner && <div className="absolute right-4 top-4"><SaveButton listingId={l.id} saved={isSaved} back={`/listing/${l.id}`} /></div>}
            {summary}

            {owner ? (
              <p className="mt-4 rounded-lg bg-black/5 p-3 text-sm">This is your listing · {l.views} views</p>
            ) : thread ? (
              <div className="mt-4 space-y-2">
                <Link href={`/messages/${thread.id}`} className="btn-primary w-full">Message seller</Link>
                {l.seller.phone && <a href={`tel:${l.seller.phone}`} className="btn-ghost w-full"><Phone className="h-4 w-4" aria-hidden />Call {l.seller.phone}</a>}
              </div>
            ) : (
              <form action={unlockContact} className="mt-4">
                <input type="hidden" name="id" value={l.id} />
                <button className="btn-primary w-full">Contact seller · {money(UNLOCK_CENTS)}</button>
                <p className="mt-2 text-xs text-black/55">One-time fee unlocks messaging and the seller&apos;s phone number for this listing. It keeps spam away from sellers.</p>
              </form>
            )}
          </div>

          <div className="card p-5 text-sm">
            <p className="label">Seller</p>
            <p className="font-semibold">{l.seller.companyName || l.seller.name}</p>
            <p className="text-black/60">Member since {l.seller.createdAt.getFullYear()}</p>
          </div>

          {owner && live && (
            <div id="feature" className="card scroll-mt-24 space-y-3 p-5">
              <p className="display text-xl font-bold">Get more buyers</p>
              {t === 1 ? (
                <p className="flex items-start gap-2 rounded-lg border border-black/10 p-3 text-sm"><Flame className="mt-0.5 h-4 w-4 flex-none text-red-600" aria-hidden /><span>Featured in Hot Listings until <b>{l.featuredUntil?.toLocaleDateString()}</b>. Buy again to add 7 more days.</span></p>
              ) : null}
              <form action={buyBoost} className="rounded-lg border border-black/10 p-3">
                <input type="hidden" name="id" value={l.id} />
                <p className="flex items-center gap-1.5 font-semibold"><Flame className="h-4 w-4 text-red-600" aria-hidden />{BOOSTS.FEATURED.label}</p>
                <p className="text-xs text-black/60">{BOOSTS.FEATURED.blurb}</p>
                <p className="mt-1 text-sm font-semibold text-brand">+{money(BOOSTS.FEATURED.cents, true)} for {BOOSTS.FEATURED.days} days</p>
                <button className="btn-dark mt-2 w-full">{t === 1 ? "Add 7 more days" : "Feature it"}</button>
              </form>
              <form action={setListingStatus}>
                <input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="SOLD" />
                <button className="btn-ghost w-full">Mark as sold</button>
              </form>
            </div>
          )}
          {admin && !owner && (
            <form action={setListingStatus} className="card p-5">
              <input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="REMOVED" />
              <button className="btn w-full bg-red-600 text-white">Admin: remove listing</button>
            </form>
          )}
          <p className="px-1 text-xs text-black/50">
            Safety tip: inspect the truck in person, verify the title and VIN, and never wire money to someone you haven&apos;t met.
          </p>
          {!owner && live && <ReportListing listingId={l.id} loggedIn={!!user} />}
        </aside>
      </div>

      {/* Phone: price + main action always in reach */}
      <div className="h-24 lg:hidden" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="display text-2xl font-extrabold leading-none">{money(l.priceCents)}</p>
            <p className="truncate text-xs text-black/55">{l.city}, {l.state}</p>
          </div>
          {owner ? (
            <>
              <Link href={`/sell/${l.id}/edit`} className="btn-ghost">Edit</Link>
              {live && <a href="#feature" className="btn-primary"><Flame className="h-4 w-4" aria-hidden />Feature</a>}
            </>
          ) : thread ? (
            <>
              {l.seller.phone && <a href={`tel:${l.seller.phone}`} aria-label="Call seller" className="btn-ghost w-11 px-0"><Phone className="h-5 w-5" aria-hidden /></a>}
              <Link href={`/messages/${thread.id}`} className="btn-primary"><MessageSquare className="h-4 w-4" aria-hidden />Message</Link>
            </>
          ) : (
            <form action={unlockContact}>
              <input type="hidden" name="id" value={l.id} />
              <button className="btn-primary">Contact seller · {money(UNLOCK_CENTS)}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
