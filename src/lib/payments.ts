import Stripe from "stripe";
import { db } from "./db";
import { later, notifyContactUnlocked, notifyListingPublished } from "./notify";
import { BOOSTS, DEALER_PLAN, LISTING_PLANS, type BoostKind, type ListingPlanKey } from "./pricing";

// STRIPE_SECRET_KEY is the standard name; "Stripe_Secret_Key" is accepted too (it's how the key was
// first saved in Vercel, and Vercel doesn't allow renaming protected settings).
const stripeKey = () => process.env.STRIPE_SECRET_KEY || process.env.Stripe_Secret_Key;
export const stripeEnabled = () => !!stripeKey();
/** Demo payments (the "simulate payment" button) are for local testing only, never on the live site. */
export const demoPaymentsAllowed = () => !stripeEnabled() && (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_PAYMENTS === "1");
let _stripe: Stripe | null = null;
export function stripe() {
  if (!_stripe) _stripe = new Stripe(stripeKey()!);
  return _stripe;
}
const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

const DAY = 86_400_000;
const extend = (from: Date | null | undefined, days: number) => {
  const base = from && from > new Date() ? from : new Date();
  return new Date(base.getTime() + days * DAY);
};

/** Returns the URL the browser should go to in order to pay. */
export async function startCheckout(purchaseId: string): Promise<string> {
  const p = await db.purchase.findUniqueOrThrow({
    where: { id: purchaseId },
    include: { user: true, listing: true },
  });
  if (!stripeEnabled()) {
    if (!demoPaymentsAllowed()) throw new Error("Payments are not set up: add STRIPE_SECRET_KEY.");
    return `/checkout/demo?pid=${p.id}`;
  }

  const description = describe(p.kind, p.option, p.listing?.title);
  const common = {
    client_reference_id: p.userId,
    customer_email: p.user.stripeCustomerId ? undefined : p.user.email,
    customer: p.user.stripeCustomerId ?? undefined,
    metadata: { purchaseId: p.id },
    // Standard Stripe checkout. The account has Stripe "Managed Payments" (Stripe as merchant of
    // record) on by default, which requires a product tax code on every item; it's off here until
    // that's decided. See LAUNCH.md.
    managed_payments: { enabled: false },
    success_url: `${appUrl()}/checkout/success?pid=${p.id}`,
    cancel_url: `${appUrl()}${p.listingId ? `/listing/${p.listingId}` : "/dashboard"}`,
  };

  const session =
    p.kind === "DEALER"
      ? await stripe().checkout.sessions.create({
          ...common,
          mode: "subscription",
          allow_promotion_codes: true, // founding-dealer codes are Stripe promo codes
          line_items: [{
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: p.amountCents,
              recurring: { interval: "month" },
              product_data: { name: description },
            },
          }],
          subscription_data: { metadata: { userId: p.userId } },
        })
      : await stripe().checkout.sessions.create({
          ...common,
          mode: "payment",
          line_items: [{
            quantity: 1,
            price_data: { currency: "usd", unit_amount: p.amountCents, product_data: { name: description } },
          }],
        });

  await db.purchase.update({ where: { id: p.id }, data: { stripeSessionId: session.id } });
  return session.url!;
}

export function describe(kind: string, option: string | null, title?: string | null) {
  const t = title ? ` — ${title}` : "";
  switch (kind) {
    case "LISTING": {
      const [plan, boost] = (option ?? "").split("+") as [ListingPlanKey, BoostKind?];
      const extra = boost ? ` + ${BOOSTS[boost].label}` : "";
      return `Listing, ${LISTING_PLANS[plan]?.label ?? plan}${extra}${t}`;
    }
    case "FEATURED": return `${BOOSTS.FEATURED.label} boost${t}`;
    case "UNLOCK": return `Contact seller${t}`;
    case "DEALER": return "TowTruckMarket Dealer Membership";
    default: return kind;
  }
}

/** Idempotently apply what a paid purchase buys. Safe to call more than once. */
export async function fulfillPurchase(purchaseId: string, extra?: { subscriptionId?: string; customerId?: string }) {
  let fresh = false;
  const result = await db.$transaction(async (tx) => {
    const p = await tx.purchase.findUnique({ where: { id: purchaseId }, include: { listing: true } });
    if (!p || p.status === "PAID") return p;
    fresh = true;
    await tx.purchase.update({ where: { id: p.id }, data: { status: "PAID", paidAt: new Date() } });
    const l = p.listing;

    switch (p.kind) {
      case "LISTING": {
        if (!l) break;
        const [plan, boost] = (p.option ?? "").split("+") as [ListingPlanKey, BoostKind?];
        const days = LISTING_PLANS[plan].days;
        const active = l.status === "ACTIVE";
        const boostUntil = boost ? extend(null, BOOSTS[boost].days) : undefined;
        await tx.listing.update({
          where: { id: l.id },
          data: {
            status: "ACTIVE",
            durationDays: days,
            publishedAt: active ? l.publishedAt : new Date(),
            expiresAt: extend(active ? l.expiresAt : null, days),
            ...(boost === "FEATURED" ? { featuredUntil: boostUntil } : {}),
          },
        });
        break;
      }
      case "FEATURED":
        if (l) await tx.listing.update({ where: { id: l.id }, data: { featuredUntil: extend(l.featuredUntil, BOOSTS.FEATURED.days) } });
        break;
      case "UNLOCK":
        if (l) {
          await tx.thread.upsert({
            where: { listingId_buyerId: { listingId: l.id, buyerId: p.userId } },
            create: { listingId: l.id, buyerId: p.userId, sellerId: l.sellerId },
            update: {},
          });
        }
        break;
      case "DEALER":
        await tx.user.update({
          where: { id: p.userId },
          data: {
            dealerUntil: new Date(Date.now() + 31 * DAY),
            dealerPeriodStart: new Date(),
            dealerListingsUsed: 0,
            dealerBoostsUsed: 0,
            ...(extra?.subscriptionId ? { stripeSubscriptionId: extra.subscriptionId } : {}),
            ...(extra?.customerId ? { stripeCustomerId: extra.customerId } : {}),
          },
        });
        break;
    }
    return p;
  });
  // Emails go out after the payment is recorded, never inside the transaction.
  if (fresh && result) {
    if (result.kind === "LISTING") later(() => notifyListingPublished(result.id));
    if (result.kind === "UNLOCK" && result.listingId) {
      const t = await db.thread.findUnique({ where: { listingId_buyerId: { listingId: result.listingId, buyerId: result.userId } } });
      if (t) later(() => notifyContactUnlocked(t.id));
    }
  }
  return result;
}

/** Called on each monthly dealer renewal. */
export async function renewDealer(subscriptionId: string, periodEnd: Date) {
  await db.user.updateMany({
    where: { stripeSubscriptionId: subscriptionId },
    data: { dealerUntil: periodEnd, dealerPeriodStart: new Date(), dealerListingsUsed: 0, dealerBoostsUsed: 0 },
  });
}

export async function dealerAllowance(userId: string) {
  const u = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const active = !!u.dealerUntil && u.dealerUntil > new Date();
  return {
    active,
    listingsLeft: active ? Math.max(0, DEALER_PLAN.listingsPerMonth - u.dealerListingsUsed) : 0,
    boostsLeft: active ? Math.max(0, DEALER_PLAN.freeBoostsPerMonth - u.dealerBoostsUsed) : 0,
    until: u.dealerUntil,
  };
}
