"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { BOOSTS, DEALER_PLAN, LISTING_PLANS, UNLOCK_CENTS, type ListingPlanKey } from "@/lib/pricing";
import { dealerAllowance, fulfillPurchase, startCheckout, stripeEnabled } from "@/lib/payments";

const DAY = 86_400_000;

/** Seller publishes (or renews) a listing, optionally adding a boost in the same step. */
export async function publishListing(fd: FormData) {
  const user = await requireUser();
  const id = String(fd.get("id"));
  const plan = String(fd.get("plan")) as ListingPlanKey | "dealer";
  const boost = String(fd.get("boost") || "") as "" | "FEATURED" | "TOP";
  const l = await db.listing.findUnique({ where: { id } });
  if (!l || l.sellerId !== user.id) redirect("/dashboard");

  // Dealers publish from their monthly allowance, no per-listing charge.
  if (plan === "dealer") {
    const a = await dealerAllowance(user.id);
    if (!a.active || a.listingsLeft <= 0) redirect(`/sell/${id}/publish?err=dealer`);
    const base = l.status === "ACTIVE" && l.expiresAt && l.expiresAt > new Date() ? l.expiresAt : new Date();
    await db.$transaction([
      db.listing.update({
        where: { id },
        data: {
          status: "ACTIVE", isDealer: true, durationDays: DEALER_PLAN.listingDays,
          publishedAt: l.publishedAt ?? new Date(),
          expiresAt: new Date(base.getTime() + DEALER_PLAN.listingDays * DAY),
        },
      }),
      db.user.update({ where: { id: user.id }, data: { dealerListingsUsed: { increment: 1 } } }),
    ]);
    if (boost) return buyBoostFor(user.id, id, boost);
    redirect(`/listing/${id}?published=1`);
  }

  if (!(plan in LISTING_PLANS)) redirect(`/sell/${id}/publish`);
  // A boost picked at publish time rides along in the same checkout ("30d+TOP").
  const p = await db.purchase.create({
    data: {
      userId: user.id, listingId: id, kind: "LISTING",
      option: boost ? `${plan}+${boost}` : plan,
      amountCents: LISTING_PLANS[plan].cents + (boost ? BOOSTS[boost].cents : 0),
    },
  });
  redirect(await startCheckout(p.id));
}

async function buyBoostFor(userId: string, listingId: string, kind: "FEATURED" | "TOP"): Promise<never> {
  // Dealers get free Hot Listing boosts each month.
  if (kind === "FEATURED") {
    const a = await dealerAllowance(userId);
    if (a.boostsLeft > 0) {
      const p = await db.purchase.create({ data: { userId, listingId, kind, amountCents: 0 } });
      await fulfillPurchase(p.id);
      await db.user.update({ where: { id: userId }, data: { dealerBoostsUsed: { increment: 1 } } });
      redirect(`/listing/${listingId}?boosted=1`);
    }
  }
  const p = await db.purchase.create({ data: { userId, listingId, kind, amountCents: BOOSTS[kind].cents } });
  redirect(await startCheckout(p.id));
}

export async function buyBoost(fd: FormData) {
  const user = await requireUser();
  const id = String(fd.get("id"));
  const kind = String(fd.get("kind")) as "FEATURED" | "TOP";
  if (!(kind in BOOSTS)) redirect("/dashboard");
  const l = await db.listing.findUnique({ where: { id } });
  if (!l || l.sellerId !== user.id || l.status !== "ACTIVE") redirect("/dashboard");
  await buyBoostFor(user.id, id, kind);
}

/** Buyer pays a small fee to unlock messaging + phone for one listing. */
export async function unlockContact(fd: FormData) {
  const id = String(fd.get("id"));
  const user = await requireUser(`/listing/${id}`);
  const l = await db.listing.findUnique({ where: { id } });
  if (!l) redirect("/browse");
  if (l.sellerId === user.id) redirect(`/listing/${id}`);
  const existing = await db.thread.findUnique({ where: { listingId_buyerId: { listingId: id, buyerId: user.id } } });
  if (existing) redirect(`/messages/${existing.id}`);
  const p = await db.purchase.create({ data: { userId: user.id, listingId: id, kind: "UNLOCK", amountCents: UNLOCK_CENTS } });
  redirect(await startCheckout(p.id));
}

export async function becomeDealer() {
  const user = await requireUser("/dealers");
  const p = await db.purchase.create({ data: { userId: user.id, kind: "DEALER", amountCents: DEALER_PLAN.cents } });
  redirect(await startCheckout(p.id));
}

export async function manageBilling() {
  const user = await requireUser();
  if (!stripeEnabled() || !user.stripeCustomerId) redirect("/dashboard");
  const { stripe } = await import("@/lib/payments");
  const s = await stripe().billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${process.env.APP_URL}/dashboard`,
  });
  redirect(s.url);
}

/** Demo mode only (no Stripe key configured): mark a purchase paid. */
export async function demoPay(fd: FormData) {
  if (stripeEnabled()) redirect("/");
  const user = await requireUser();
  const pid = String(fd.get("pid"));
  const p = await db.purchase.findUnique({ where: { id: pid } });
  if (!p || p.userId !== user.id) redirect("/");
  await fulfillPurchase(p.id);
  redirect(`/checkout/success?pid=${p.id}`);
}
