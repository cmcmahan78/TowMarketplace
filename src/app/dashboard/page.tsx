import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money, DEALER_PLAN } from "@/lib/pricing";
import { photosOf, tier } from "@/lib/listings";
import { dealerAllowance, stripeEnabled } from "@/lib/payments";
import { deleteDraft } from "@/app/actions/listings";
import { manageBilling } from "@/app/actions/checkout";

export const metadata = { title: "My listings" };
export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await requireUser("/dashboard");
  const { saved } = await searchParams;
  const [listings, dealer, purchases] = await Promise.all([
    db.listing.findMany({ where: { sellerId: user.id }, orderBy: { createdAt: "desc" } }),
    dealerAllowance(user.id),
    db.purchase.findMany({ where: { userId: user.id, status: "PAID" }, orderBy: { paidAt: "desc" }, take: 10, include: { listing: true } }),
  ]);
  const now = new Date();
  const statusOf = (l: (typeof listings)[number]) =>
    l.status === "ACTIVE" && l.expiresAt && l.expiresAt <= now ? "EXPIRED" : l.status;
  const badge: Record<string, string> = {
    ACTIVE: "bg-green-100 text-green-800", DRAFT: "bg-black/10", EXPIRED: "bg-orange-100 text-orange-800",
    SOLD: "bg-blue-100 text-blue-800", REMOVED: "bg-red-100 text-red-800",
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {saved && <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-900">Changes saved.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="display text-4xl font-bold">My listings</h1>
        <Link href="/sell" className="btn-primary ml-auto">+ New listing</Link>
      </div>

      <div className="card mt-4 flex flex-wrap items-center gap-3 p-4 text-sm">
        {dealer.active ? (
          <>
            <span className="rounded bg-navy px-2 py-0.5 text-xs font-bold text-white">✓ DEALER</span>
            <span>{dealer.listingsLeft}/{DEALER_PLAN.listingsPerMonth} listings and {dealer.boostsLeft}/{DEALER_PLAN.freeBoostsPerMonth} free boosts left · renews {dealer.until?.toLocaleDateString()}</span>
            {stripeEnabled() && user.stripeCustomerId && (
              <form action={manageBilling} className="ml-auto"><button className="btn-ghost">Manage billing</button></form>
            )}
          </>
        ) : (
          <>
            <span>Selling more than a few trucks? The dealer plan includes {DEALER_PLAN.listingsPerMonth} listings a month for {money(DEALER_PLAN.cents)}.</span>
            <Link href="/dealers" className="ml-auto font-semibold text-brand-deep underline">Learn more</Link>
          </>
        )}
      </div>

      <div className="mt-6 space-y-3">
        {listings.length === 0 && <p className="card p-8 text-center text-black/60">You haven&apos;t listed anything yet.</p>}
        {listings.map((l) => {
          const st = statusOf(l);
          const t = tier(l, now);
          return (
            <div key={l.id} className="card flex flex-col gap-4 p-3 sm:flex-row sm:items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photosOf(l)[0] ?? ""} alt="" className="h-24 w-full flex-none rounded-lg bg-black/10 object-cover sm:w-32" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded px-2 py-0.5 text-xs font-bold ${badge[st]}`}>{st}</span>
                  {t === 2 && <span className="rounded bg-brand px-2 py-0.5 text-xs font-bold text-white">TOP until {l.topUntil?.toLocaleDateString()}</span>}
                  {t === 1 && <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white">HOT until {l.featuredUntil?.toLocaleDateString()}</span>}
                </div>
                <Link href={`/listing/${l.id}`} className="mt-1 block truncate font-semibold hover:underline">{l.title}</Link>
                <p className="text-sm text-black/60">
                  {money(l.priceCents)} · {l.views} views
                  {st === "ACTIVE" && l.expiresAt && ` · runs until ${l.expiresAt.toLocaleDateString()}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/sell/${l.id}/edit`} className="btn-ghost">Edit</Link>
                {(st === "DRAFT" || st === "EXPIRED" || st === "ACTIVE") && (
                  <Link href={`/sell/${l.id}/publish`} className="btn-dark">{st === "DRAFT" ? "Publish" : st === "EXPIRED" ? "Relist" : "Extend"}</Link>
                )}
                {st === "ACTIVE" && <Link href={`/listing/${l.id}`} className="btn-primary">Boost</Link>}
                {st === "DRAFT" && (
                  <form action={deleteDraft}><input type="hidden" name="id" value={l.id} /><button className="btn-ghost text-red-700">Delete</button></form>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {purchases.length > 0 && (
        <section className="mt-10">
          <h2 className="display text-2xl font-bold">Recent payments</h2>
          <table className="card mt-2 w-full overflow-hidden text-left text-sm">
            <tbody>
              {purchases.map((p) => (
                <tr key={p.id} className="border-b border-black/5 last:border-0">
                  <td className="p-3">{p.paidAt?.toLocaleDateString()}</td>
                  <td className="p-3">{p.kind === "LISTING" ? "Listing" : p.kind === "FEATURED" ? "Hot Listing boost" : p.kind === "TOP" ? "Top of Search boost" : p.kind === "UNLOCK" ? "Contact unlock" : "Dealer membership"}
                    {p.listing && <span className="text-black/50"> · {p.listing.title}</span>}</td>
                  <td className="p-3 text-right font-medium">{money(p.amountCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
