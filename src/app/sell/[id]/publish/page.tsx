import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { BOOSTS, DEALER_PLAN, LISTING_PLANS, money } from "@/lib/pricing";
import { dealerAllowance, stripeEnabled } from "@/lib/payments";
import { publishListing } from "@/app/actions/checkout";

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
              <label className="flex cursor-pointer flex-col rounded-xl border-2 border-black/10 p-4 has-[:checked]:border-amber-brand has-[:checked]:bg-amber-50 sm:col-span-3">
                <span className="flex items-center gap-2 font-semibold"><input type="radio" name="plan" value="dealer" defaultChecked /> Dealer listing · {DEALER_PLAN.listingDays} days · included</span>
                <span className="text-sm text-black/60">{dealer.listingsLeft} of {DEALER_PLAN.listingsPerMonth} dealer listings left this month.</span>
              </label>
            )}
            {Object.entries(LISTING_PLANS).map(([k, p], n) => (
              <label key={k} className="flex cursor-pointer flex-col rounded-xl border-2 border-black/10 p-4 has-[:checked]:border-amber-brand has-[:checked]:bg-amber-50">
                <span className="flex items-center gap-2 font-semibold">
                  <input type="radio" name="plan" value={k} defaultChecked={!(dealer.active && dealer.listingsLeft > 0) && n === 0} /> {p.label}
                </span>
                <span className="display mt-1 text-3xl font-extrabold">{money(p.cents)}</span>
                {n === 2 && <span className="text-xs font-semibold text-amber-deep">Best value</span>}
              </label>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="display text-2xl font-bold">Want it seen first? <span className="text-base font-normal text-black/50">(optional)</span></h2>
          <div className="mt-3 grid gap-3">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-black/10 p-4 has-[:checked]:border-amber-brand">
              <input type="radio" name="boost" value="" defaultChecked className="mt-1" />
              <span><b>No boost</b><br /><span className="text-sm text-black/60">Standard placement, sorted by newest.</span></span>
            </label>
            {(["FEATURED", "TOP"] as const).map((k) => (
              <label key={k} className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-black/10 p-4 has-[:checked]:border-amber-brand has-[:checked]:bg-amber-50">
                <input type="radio" name="boost" value={k} className="mt-1" />
                <span>
                  <b>{k === "TOP" ? "⬆" : "🔥"} {BOOSTS[k].label} · +{money(BOOSTS[k].cents)}</b>
                  {k === "FEATURED" && dealer.boostsLeft > 0 && <span className="ml-2 rounded bg-green-100 px-1.5 text-xs font-semibold text-green-800">free for dealers ({dealer.boostsLeft} left)</span>}
                  <br /><span className="text-sm text-black/60">{BOOSTS[k].blurb}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <button className="btn-primary w-full py-3.5 text-base">Continue to payment →</button>
        <p className="text-center text-xs text-black/50">
          {stripeEnabled() ? "Secure checkout by Stripe. Your listing goes live as soon as payment clears." : "Demo mode: no real card is charged."}
          {" "}Listing fees are non-refundable once published. See the <Link href="/refund-policy" className="underline">refund policy</Link>.
        </p>
      </form>
    </div>
  );
}
