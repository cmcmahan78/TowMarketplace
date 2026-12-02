import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { BOOSTS, DEALER_PLAN, LISTING_PLANS, money } from "@/lib/pricing";
import { dealerAllowance, stripeEnabled } from "@/lib/payments";
import { publishListing } from "@/app/actions/checkout";
import { ArrowRight, Flame } from "lucide-react";

export const metadata = { title: "Publish your listing" };

export default async function Publish({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ err?: string }> }) {
  const { id } = await params;
  const { err } = await searchParams;
  const user = await requireUser(`/sell/${id}/publish`);
  const l = await db.listing.findUnique({ where: { id } });
  if (!l || l.sellerId !== user.id) notFound();
  const dealer = await dealerAllowance(user.id);
  const renewing = l.status === "ACTIVE";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="display text-4xl font-bold">{renewing ? "Extend your listing" : "Publish your listing"}</h1>
      <p className="text-black/60">“{l.title}” · <Link href={`/sell/${l.id}/edit`} className="underline">edit details</Link> · <Link href={`/listing/${l.id}`} className="underline">preview</Link></p>
      {err === "dealer" && <p className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-800">You&apos;ve used this month&apos;s dealer listings. Pick a paid plan below.</p>}

      <form action={publishListing} className="mt-6 space-y-6">
        <input type="hidden" name="id" value={l.id} />
        <section className="card p-5">
          <h2 className="display text-2xl font-bold">How long should it run?</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {dealer.active && dealer.listingsLeft > 0 && (
              <label className="flex cursor-pointer flex-col rounded-xl border-2 border-black/10 p-4 has-[:checked]:border-brand has-[:checked]:bg-blue-50 sm:col-span-3">
                <span className="flex items-center gap-2 font-semibold"><input type="radio" name="plan" value="dealer" defaultChecked /> Dealer listing · {DEALER_PLAN.listingDays} days · included</span>
                <span className="text-sm text-black/60">{dealer.listingsLeft} of {DEALER_PLAN.listingsPerMonth} dealer listings left this month.</span>
              </label>
            )}
            {Object.entries(LISTING_PLANS).map(([k, p], n) => (
              <label key={k} className="flex cursor-pointer flex-col rounded-xl border-2 border-black/10 p-4 has-[:checked]:border-brand has-[:checked]:bg-blue-50">
                <span className="flex items-center gap-2 font-semibold">
                  <input type="radio" name="plan" value={k} defaultChecked={!(dealer.active && dealer.listingsLeft > 0) && n === 0} /> {p.label}
                </span>
                <span className="display mt-1 text-3xl font-extrabold">{money(p.cents)}</span>
                {n === 2 && <span className="text-xs font-semibold text-brand-deep">Best value</span>}
              </label>
            ))}
          </div>
        </section>

        <label className="flex cursor-pointer items-start gap-4 rounded-xl border-2 border-blue-200 bg-blue-50/60 p-5 transition has-[:checked]:border-brand has-[:checked]:bg-blue-50">
          <input type="checkbox" name="boost" value="FEATURED" className="mt-1.5 h-5 w-5 flex-none accent-[#1d5bd8]" />
          <span>
            <span className="flex items-center gap-1.5 text-lg font-semibold"><Flame className="h-5 w-5 text-red-600" aria-hidden />{BOOSTS.FEATURED.label}</span>
            <span className="mt-1 block text-black/70">{BOOSTS.FEATURED.blurb}</span>
            <span className="mt-2 block font-semibold text-brand">
              {dealer.boostsLeft > 0
                ? <>Free with your dealer plan ({dealer.boostsLeft} left this month)</>
                : <>+{money(BOOSTS.FEATURED.cents, true)} for {BOOSTS.FEATURED.days} days</>}
            </span>
          </span>
        </label>

        <button className="btn-primary w-full py-3.5 text-base">Continue to payment<ArrowRight className="h-5 w-5" aria-hidden /></button>
        <p className="text-center text-xs text-black/50">
          {stripeEnabled() ? "Secure checkout by Stripe. Your listing goes live as soon as payment clears." : "Demo mode: no real card is charged."}
          {" "}Listing fees are non-refundable once published. See the <Link href="/refund-policy" className="underline">refund policy</Link>.
        </p>
      </form>
    </div>
  );
}
