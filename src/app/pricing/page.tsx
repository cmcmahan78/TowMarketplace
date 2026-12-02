import Link from "next/link";
import { BOOSTS, DEALER_PLAN, LISTING_PLANS, UNLOCK_CENTS, money } from "@/lib/pricing";

export const metadata = { title: "Pricing" };

export default function Pricing() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="display text-5xl font-bold">Simple pricing</h1>
      <p className="mt-2 text-black/60">Cheap to list. Pay more only if you want to be seen first.</p>

      <h2 className="display mt-10 text-3xl font-bold">List a truck</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        {Object.values(LISTING_PLANS).map((p) => (
          <div key={p.label} className="card p-6">
            <p className="font-semibold">{p.label}</p>
            <p className="display text-5xl font-extrabold">{money(p.cents)}</p>
            <p className="mt-2 text-sm text-black/60">Full spec sheet, up to 20 photos, buyer messaging.</p>
          </div>
        ))}
      </div>

      <h2 className="display mt-10 text-3xl font-bold">Get to the top</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {(["FEATURED", "TOP"] as const).map((k) => (
          <div key={k} className={`card p-6 ${k === "TOP" ? "ring-2 ring-brand" : ""}`}>
            <p className="font-semibold">{k === "TOP" ? "⬆" : "🔥"} {BOOSTS[k].label}</p>
            <p className="display text-5xl font-extrabold">{money(BOOSTS[k].cents)}<span className="text-lg font-semibold text-black/50"> / {BOOSTS[k].days} days</span></p>
            <p className="mt-2 text-sm text-black/60">{BOOSTS[k].blurb}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-black/60">How search ranks listings: <b>Top of Search</b> first, then <b>Hot Listings</b>, then everything else. The buyer&apos;s chosen sort (newest, price, miles) applies within each group.</p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="card border-0 bg-gradient-to-br from-navy to-brand-deep p-6 text-white">
          <p className="font-semibold text-brand-sky">Dealers & shops</p>
          <p className="display text-5xl font-extrabold">{money(DEALER_PLAN.cents)}<span className="text-lg text-white/60"> / month</span></p>
          <p className="mt-2 text-sm text-white/70">{DEALER_PLAN.listingsPerMonth} listings a month, {DEALER_PLAN.listingDays}-day runs, a Dealer badge and {DEALER_PLAN.freeBoostsPerMonth} free Hot Listing boosts.</p>
          <Link href="/dealers" className="btn-white mt-4">See dealer plan</Link>
        </div>
        <div className="card p-6">
          <p className="font-semibold">Buyers</p>
          <p className="display text-5xl font-extrabold">Free <span className="text-lg font-semibold text-black/50">to browse</span></p>
          <p className="mt-2 text-sm text-black/60">A one-time {money(UNLOCK_CENTS)} fee per listing unlocks messaging and the seller&apos;s phone number. Sellers hear from serious buyers, not spam.</p>
        </div>
      </div>
    </div>
  );
}
