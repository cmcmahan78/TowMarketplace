import Link from "next/link";
import { db } from "@/lib/db";
import { liveWhere } from "@/lib/listings";
import { CATEGORIES } from "@/lib/catalog";
import ListingCard from "@/components/ListingCard";
import Grid from "@/components/Grid";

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
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-amber-brand">Tow trucks · Wreckers · Rotators · Equipment</p>
            <h1 className="display mt-3 text-5xl font-extrabold leading-[0.95] md:text-7xl">
              Find your next truck.<br /><span className="text-amber-brand">Sell your last one.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-white/75">
              The marketplace made for the towing industry. Every listing has the details tow operators actually need:
              body make, bed length, wheel-lift rating, capacity and CDL.
            </p>
            <form action="/browse" className="mt-7 flex max-w-lg gap-2">
              <input name="q" placeholder="Search: Jerr-Dan rollback, F-550, 50 ton rotator…" className="input flex-1 text-ink" />
              <button className="btn-primary">Search</button>
            </form>
            <div className="mt-4 flex gap-3">
              <Link href="/browse" className="btn border border-white/25 text-white hover:bg-white/10">Browse all</Link>
              <Link href="/sell" className="btn-primary">Sell a truck — from $19</Link>
            </div>
          </div>
          <div className="hidden items-center justify-center md:flex">
            <svg viewBox="0 0 400 220" className="w-full max-w-md" aria-hidden>
              <rect x="0" y="190" width="400" height="6" fill="#2a2e36" />
              <path d="M20 120 L230 88 L230 104 L28 136 Z" fill="#f5a400" />
              <rect x="20" y="136" width="230" height="26" rx="3" fill="#3a3f49" />
              <path d="M250 96 h70 l40 44 v34 h-110 z" fill="#f5a400" />
              <path d="M262 106 h48 l28 32 h-76 z" fill="#16181d" opacity=".85" />
              <rect x="300" y="84" width="34" height="8" rx="3" fill="#e53935" />
              <circle cx="80" cy="180" r="22" fill="#16181d" stroke="#f4f5f7" strokeWidth="5" />
              <circle cx="130" cy="180" r="22" fill="#16181d" stroke="#f4f5f7" strokeWidth="5" />
              <circle cx="320" cy="180" r="22" fill="#16181d" stroke="#f4f5f7" strokeWidth="5" />
              <path d="M10 146 h12 v18 h-12z" fill="#f5a400" />
            </svg>
          </div>
        </div>
        <div className="hazard h-2" />
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-10">
        <h2 className="display text-3xl font-bold">Shop by category</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/browse?category=${c.slug}`} className="card p-4 transition hover:border-amber-brand hover:shadow">
              <p className="font-semibold">{c.name}</p>
              <p className="mt-0.5 text-xs text-black/55">{c.hint}</p>
              <p className="mt-2 text-xs font-semibold text-amber-deep">{count(c.slug)} listed</p>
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
            <Link href="/pricing" className="text-sm font-semibold text-amber-deep hover:underline">Feature yours →</Link>
          </div>
          <div className="mt-4"><Grid>{hot.map((l) => <ListingCard key={l.id} l={l} />)}</Grid></div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 pt-12">
        <div className="flex items-end justify-between">
          <h2 className="display text-3xl font-bold">Just listed</h2>
          <Link href="/browse?sort=newest" className="text-sm font-semibold text-amber-deep hover:underline">View all →</Link>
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
            ["02", "Pay a small fee to go live", "Listings start at $19 for 30 days. Want more eyes? Add a Hot Listing or Top of Search boost to jump ahead of the pack."],
            ["03", "Talk to serious buyers", "Buyers pay a small fee to contact you, so you hear from people who mean it. Message or call, then close the deal your way."],
          ].map(([n, t, d]) => (
            <div key={n} className="card p-6">
              <p className="display text-4xl font-extrabold text-amber-brand">{n}</p>
              <h3 className="mt-2 text-lg font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-black/65">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col items-start gap-4 rounded-2xl bg-ink p-8 text-white md:flex-row md:items-center">
          <div>
            <h3 className="display text-3xl font-bold">Run a dealership or upfit shop?</h3>
            <p className="text-white/70">20 listings a month, 60-day runs, a Dealer badge and free boosts for one monthly price.</p>
          </div>
          <Link href="/dealers" className="btn-primary md:ml-auto">See dealer plan</Link>
        </div>
      </section>
    </>
  );
}
