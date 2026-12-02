import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fulfillPurchase, stripe, stripeEnabled } from "@/lib/payments";

export const dynamic = "force-dynamic";

export default async function Success({ searchParams }: { searchParams: Promise<{ pid?: string }> }) {
  const { pid } = await searchParams;
  const user = await requireUser();
  let p = pid ? await db.purchase.findUnique({ where: { id: pid } }) : null;
  if (!p || p.userId !== user.id) notFound();

  // Don't make the buyer wait for the webhook: confirm with Stripe directly.
  if (p.status !== "PAID" && stripeEnabled() && p.stripeSessionId) {
    const s = await stripe().checkout.sessions.retrieve(p.stripeSessionId);
    if (s.payment_status === "paid" || s.payment_status === "no_payment_required") {
      await fulfillPurchase(p.id, {
        subscriptionId: typeof s.subscription === "string" ? s.subscription : s.subscription?.id,
        customerId: typeof s.customer === "string" ? s.customer : s.customer?.id,
      });
      p = await db.purchase.findUniqueOrThrow({ where: { id: p.id } });
    }
  }

  if (p.status === "PAID") {
    if (p.kind === "UNLOCK" && p.listingId) {
      const t = await db.thread.findUnique({ where: { listingId_buyerId: { listingId: p.listingId, buyerId: user.id } } });
      if (t) redirect(`/messages/${t.id}?new=1`);
    }
    if (p.kind === "LISTING" && p.listingId) redirect(`/listing/${p.listingId}?published=1`);
    if ((p.kind === "FEATURED" || p.kind === "TOP") && p.listingId) redirect(`/listing/${p.listingId}?boosted=1`);
    if (p.kind === "DEALER") redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <meta httpEquiv="refresh" content="3" />
      <h1 className="display text-3xl font-bold">Confirming your payment…</h1>
      <p className="mt-2 text-black/60">This usually takes a few seconds. The page refreshes on its own.</p>
      <Link href="/dashboard" className="btn-ghost mt-6">Go to dashboard</Link>
    </div>
  );
}
