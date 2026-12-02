import Link from "next/link";
import { db } from "@/lib/db";
import { liveWhere, savedIds } from "@/lib/listings";
import { currentUser } from "@/lib/auth";
import { trendingIds } from "@/lib/trending";
import { CATEGORIES } from "@/lib/catalog";
import ListingCard from "@/components/ListingCard";
import Grid from "@/components/Grid";
import HeroCarousel from "@/components/HeroCarousel";
import CategoryCard from "@/components/CategoryCard";
import { LISTING_PLANS, money } from "@/lib/pricing";
import { ArrowRight, Flame } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Home() {
  const now = new Date();
  const [saved, trending] = await Promise.all([savedIds((await currentUser())?.id), trendingIds()]);
  const [hot, latest, counts] = await Promise.all([
    db.listing.findMany({
      where: { ...liveWhere(now), featuredUntil: { gt: now } },
      orderBy: { featuredUntil: "desc" },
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
        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-6 md:py-28">
          <div className="max-w-xl">
            <p className="hidden text-sm font-semibold uppercase tracking-widest text-brand-sky sm:block">Tow trucks · Wreckers · Rotators · Equipment</p>
            <h1 className="display text-[2.6rem] font-extrabold leading-[0.95] drop-shadow sm:mt-3 sm:text-5xl md:text-7xl">
              Find your next truck.<br /><span className="text-brand-sky">Sell your last one.</span>
            </h1>
            <p className="mt-5 hidden max-w-lg text-lg text-white/85 sm:block">
              The marketplace made for the towing industry. Every listing has the details tow operators actually need:
              body make, bed length, wheel-lift rating, capacity and CDL.
            </p>
            <form action="/browse" className="mt-5 flex max-w-lg gap-2 sm:mt-7">
              <input name="q" placeholder="Try “Jerr-Dan rollback” or “rotator”" className="input flex-1 text-navy" />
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
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {CATEGORIES.map((c) => <CategoryCard key={c.slug} c={c} count={count(c.slug)} />)}
        </div>
      </section>

      {hot.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="display flex items-center gap-2 text-3xl font-bold"><Flame className="h-7 w-7 text-red-600" aria-hidden />Hot listings</h2>
              <p className="text-sm text-black/60">Featured trucks getting extra attention right now.</p>
            </div>
            <Link href="/pricing" className="text-sm font-semibold text-brand-deep hover:underline inline-flex items-center gap-1">Feature yours<ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          <div className="mt-4"><Grid>{hot.map((l) => <ListingCard key={l.id} l={l} saved={saved.has(l.id)} back="/" trending={trending.has(l.id)} />)}</Grid></div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 pt-12">
        <div className="flex items-end justify-between">
          <h2 className="display text-3xl font-bold">Just listed</h2>
          <Link href="/browse?sort=newest" className="text-sm font-semibold text-brand-deep hover:underline inline-flex items-center gap-1">View all<ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
        <div className="mt-4">
          {latest.length ? (
            <Grid>{latest.map((l) => <ListingCard key={l.id} l={l} saved={saved.has(l.id)} back="/" trending={trending.has(l.id)} />)}</Grid>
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
            ["02", "Pay a small fee to go live", `Listings start at ${money(LISTING_PLANS["30d"].cents)} for 30 days. Want more eyes? Feature it in Hot Listings for $5 to land on the home page and the first page of search.`],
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
