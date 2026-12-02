import Link from "next/link";
import { db } from "@/lib/db";
import { liveWhere } from "@/lib/listings";
import { CATEGORIES } from "@/lib/catalog";
import ListingCard from "@/components/ListingCard";
import Grid from "@/components/Grid";
import HeroCarousel from "@/components/HeroCarousel";
import { LISTING_PLANS, money } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function Home() {
  const now = new Date();
  const [hot, latest, counts] = await Promise.all([
    db.listing.findMany({
      where: { ...liveWhere(now), featuredUntil: { gt: now } },
      orderBy: [{ topUntil: "desc" }, { featuredUntil: "desc" }],
      take: 8,
    }),
    db.listing.findMany({ where: liveWhere(now), orderBy: { publishedAt: "desc" }, take: 8 }),
    db.listing.groupBy({ by: ["category"], where: liveWhere(now), _count: true }),
  ]);
  const count = (slug: string) => counts.find((c) => c.category === slug)?._count ?? 0;

  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <HeroCarousel />
        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-8 md:py-28">
          <div className="max-w-xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-sky">Tow trucks · Wreckers · Rotators · Equipment</p>
            <h1 className="display mt-3 text-5xl font-extrabold leading-[0.95] drop-shadow md:text-7xl">
              Find your next truck.<br /><span className="text-brand-sky">Sell your last one.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-white/85">
              The marketplace made for the towing industry. Every listing has the details tow operators actually need:
              body make, bed length, wheel-lift rating, capacity and CDL.
            </p>
            <form action="/browse" className="mt-7 flex max-w-lg gap-2">
              <input name="q" placeholder="Search: Jerr-Dan rollback, F-550, 50 ton rotator…" className="input flex-1 text-navy" />
              <button className="btn-primary">Search</button>
            </form>
            <div className="mt-4 flex gap-3">
              <Link href="/browse" className="btn border border-white/40 bg-black/30 text-white backdrop-blur hover:bg-white/10">Browse all</Link>
              <Link href="/sell" className="btn-primary">Sell a truck — from {money(LISTING_PLANS["30d"].cents)}</Link>
            </div>
          </div>
        </div>
        <div className="accent-bar relative h-2" />
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-10">
        <h2 className="display text-3xl font-bold">Shop by category</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/browse?category=${c.slug}`} className="card p-4 transition hover:border-brand hover:shadow">
              <p className="font-semibold">{c.name}</p>
              <p className="mt-0.5 text-xs text-black/55">{c.hint}</p>
              <p className="mt-2 text-xs font-semibold text-brand-deep">{count(c.slug)} listed</p>
            </Link>
          ))}
        </div>
      </section>

      {hot.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="display text-3xl font-bold">🔥 Hot listings</h2>
              <p className="text-sm text-black/60">Featured trucks getting extra attention right now.</p>
            </div>
            <Link href="/pricing" className="text-sm font-semibold text-brand-deep hover:underline">Feature yours →</Link>
          </div>
          <div className="mt-4"><Grid>{hot.map((l) => <ListingCard key={l.id} l={l} />)}</Grid></div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 pt-12">
        <div className="flex items-end justify-between">
          <h2 className="display text-3xl font-bold">Just listed</h2>
          <Link href="/browse?sort=newest" className="text-sm font-semibold text-brand-deep hover:underline">View all →</Link>
        </div>
        <div className="mt-4">
          {latest.length ? (
            <Grid>{latest.map((l) => <ListingCard key={l.id} l={l} />)}</Grid>
          ) : (
            <p className="card p-8 text-center text-black/60">No listings yet. <Link href="/sell" className="font-semibold underline">Be the first</Link>.</p>
          )}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-16">
        <h2 className="display text-3xl font-bold">How it works</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            ["01", "List your truck", "Upload photos and fill in the spec sheet: chassis, body, bed, capacity, wheel-lift and CDL. Buyers see exactly what they're getting."],
            ["02", "Pay a small fee to go live", `Listings start at ${money(LISTING_PLANS["30d"].cents)} for 30 days. Want more eyes? Add a Hot Listing or Top of Search boost to jump ahead of the pack.`],
            ["03", "Talk to serious buyers", "Buyers pay a small fee to contact you, so you hear from people who mean it. Message or call, then close the deal your way."],
          ].map(([n, t, d]) => (
            <div key={n} className="card p-6">
              <p className="display text-4xl font-extrabold text-brand">{n}</p>
              <h3 className="mt-2 text-lg font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-black/65">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col items-start gap-4 rounded-2xl bg-gradient-to-r from-navy to-brand-deep p-8 text-white md:flex-row md:items-center">
          <div>
            <h3 className="display text-3xl font-bold">Run a dealership or upfit shop?</h3>
            <p className="text-white/70">20 listings a month, 60-day runs, a Dealer badge and free boosts for one monthly price.</p>
          </div>
          <Link href="/dealers" className="btn-white md:ml-auto">See dealer plan</Link>
        </div>
      </section>
    </>
  );
}
