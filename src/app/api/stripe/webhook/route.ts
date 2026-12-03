import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { fulfillPurchase, renewDealer, stripe, stripeEnabled } from "@/lib/payments";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export async function POST(req: Request) {
  if (!stripeEnabled() || !env("STRIPE_WEBHOOK_SECRET")) return new NextResponse("Stripe not configured", { status: 400 });
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", env("STRIPE_WEBHOOK_SECRET")!);
  } catch {
    return new NextResponse("Bad signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const s = event.data.object;
      const pid = s.metadata?.purchaseId;
      if (pid && (s.payment_status === "paid" || s.payment_status === "no_payment_required")) {
        await fulfillPurchase(pid, {
          subscriptionId: typeof s.subscription === "string" ? s.subscription : s.subscription?.id,
          customerId: typeof s.customer === "string" ? s.customer : s.customer?.id,
        });
      }
      break;
    }
    case "invoice.paid": {
      // Monthly dealer renewal: extend membership and reset monthly allowances.
      const inv = event.data.object as Stripe.Invoice & { subscription?: string | null };
      const sub = (inv.parent?.subscription_details?.subscription ?? inv.subscription) as string | Stripe.Subscription | null | undefined;
      const subId = typeof sub === "string" ? sub : sub?.id;
      const end = inv.lines?.data?.[0]?.period?.end;
      if (subId && end && inv.billing_reason === "subscription_cycle") await renewDealer(subId, new Date(end * 1000));
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      await db.user.updateMany({ where: { stripeSubscriptionId: sub.id }, data: { dealerUntil: new Date() } });
      break;
    }
  }
  return NextResponse.json({ received: true });
}
