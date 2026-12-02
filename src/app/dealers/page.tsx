import Link from "next/link";
import { DEALER_PLAN, money } from "@/lib/pricing";
import { currentUser, isDealer } from "@/lib/auth";
import { becomeDealer } from "@/app/actions/checkout";
import { stripeEnabled } from "@/lib/payments";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export const metadata = { title: "Dealer membership" };

export default async function Dealers() {
  const user = await currentUser();
  const perks = [
    [`${DEALER_PLAN.listingsPerMonth} listings every month`, "Post up to 20 trucks or pieces of equipment each month with no per-listing fees."],
    [`${DEALER_PLAN.listingDays}-day listings`, "Every dealer listing runs a full 60 days, so your inventory stays in front of buyers longer."],
    ["Dealer badge", "Your listings carry a verified Dealer badge so buyers know they're dealing with a pro."],
    [`${DEALER_PLAN.freeBoostsPerMonth} free Hot Listing boosts a month`, "Put a truck on the home page and above regular listings at no extra cost."],
    ["Cancel anytime", "Manage your card or cancel from your dashboard. No contracts."],
  ];
  return (
    <div>
      <section className="bg-gradient-to-br from-navy to-brand-deep text-white">
        <div className="mx-auto max-w-4xl px-4 py-14">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-sky">For dealers, upfitters & fleets</p>
          <h1 className="display mt-2 text-6xl font-extrabold">Move more iron.</h1>
          <p className="mt-3 max-w-xl text-white/70">Get your whole inventory of rollbacks, wreckers and rotators in front of tow operators who are ready to buy.</p>
          <p className="display mt-6 text-6xl font-extrabold text-brand-sky">{money(DEALER_PLAN.cents)}<span className="text-2xl text-white/60"> / month</span></p>
        </div>
        <div className="accent-bar h-2" />
      </section>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ul className="grid gap-3 sm:grid-cols-2">
          {perks.map(([t, d]) => (
            <li key={t} className="card p-5"><p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-5 w-5 flex-none text-brand" aria-hidden />{t}</p><p className="mt-1 text-sm text-black/60">{d}</p></li>
          ))}
        </ul>
        <div className="mt-8">
          {isDealer(user) ? (
            <Link href="/dashboard" className="btn-dark py-3.5 text-base">You&apos;re a dealer. Go to your dashboard<ArrowRight className="h-4 w-4" aria-hidden /></Link>
          ) : (
            <form action={becomeDealer}>
              <button className="btn-primary py-3.5 text-base">Become a dealer: {money(DEALER_PLAN.cents)}/mo</button>
              <p className="mt-2 text-sm text-black/60">
                {user ? "" : "You'll log in or create an account first. "}
                {stripeEnabled() ? "Got a founding-dealer code? Enter it at checkout." : "Demo mode: no real card is charged."}
              </p>
            </form>
          )}
          <p className="mt-6 text-sm">Just selling one truck? <Link href="/sell" className="font-semibold underline">List a single vehicle</Link></p>
        </div>
      </div>
    </div>
  );
}
