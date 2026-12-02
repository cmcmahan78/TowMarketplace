// Notification emails: who gets what, and the rules that keep them from being spammy.
// Every function is safe to call after a request finishes and never throws.
import { after } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";
import { layout, sendEmail } from "./email";
import { money, BOOSTS } from "./pricing";

const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");
const FOOTER = "You're getting this because you have an account on TowTruckMarket.";
const MESSAGE_QUIET_MINUTES = 15;

/** Run after the response is sent (so the person isn't kept waiting); fall back to fire-and-forget. */
export function later(fn: () => Promise<unknown>) {
  const run = () => fn().catch((e) => console.error("[notify]", e));
  try {
    after(run);
  } catch {
    void run();
  }
}

async function unsubscribeToken(userId: string) {
  return new SignJWT({ sub: userId, p: "unsub" }).setProtectedHeader({ alg: "HS256" }).sign(key());
}
/** Link in the email footer: opens a page with a confirm button (so link scanners can't unsubscribe people). */
export async function unsubscribeUrl(userId: string) {
  return `${appUrl()}/unsubscribe?t=${await unsubscribeToken(userId)}`;
}
/** For the mail app's own one-click unsubscribe button (RFC 8058): a POST endpoint. */
export async function oneClickUnsubscribeUrl(userId: string) {
  return `${appUrl()}/api/notifications/unsubscribe?t=${await unsubscribeToken(userId)}`;
}
export async function userFromUnsubscribeToken(t: string) {
  try {
    const { payload } = await jwtVerify(t, key());
    return payload.p === "unsub" && typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

/** Send once per `logKey` (or once per window when `withinMinutes` is set), only if the person wants emails. */
async function deliver(o: {
  userId: string; kind: string; logKey: string; withinMinutes?: number;
  subject: string; heading: string; lines: string[]; cta?: { label: string; url: string };
}) {
  const user = await db.user.findUnique({ where: { id: o.userId } });
  if (!user || !user.emailNotifications) return false;
  const since = o.withinMinutes ? new Date(Date.now() - o.withinMinutes * 60_000) : new Date(0);
  if (await db.notificationLog.findFirst({ where: { key: o.logKey, createdAt: { gt: since } } })) return false;
  // Record first, so two requests at the same moment can't both send.
  await db.notificationLog.create({ data: { userId: user.id, kind: o.kind, key: o.logKey } });
  const { html, text } = layout({ heading: o.heading, lines: o.lines, cta: o.cta, footer: FOOTER, unsubscribeUrl: await unsubscribeUrl(user.id) });
  return sendEmail({ to: user.email, subject: o.subject, html, text, unsubscribeUrl: await oneClickUnsubscribeUrl(user.id) });
}

const firstName = (u: { name: string; companyName: string | null }) => u.companyName || u.name.split(" ")[0];

/** Someone saved (hearted) a listing: tell the seller, once per person per listing. */
export async function notifyListingSaved(listingId: string, saverId: string) {
  const l = await db.listing.findUnique({ where: { id: listingId }, include: { _count: { select: { savedBy: true } } } });
  if (!l || l.sellerId === saverId) return;
  return deliver({
    userId: l.sellerId, kind: "SAVED", logKey: `saved:${l.id}:${saverId}`,
    subject: `Someone saved your listing: ${l.title}`,
    heading: "A buyer saved your listing",
    lines: [
      `Someone added "${l.title}" (${money(l.priceCents)}) to their saved listings.`,
      `It has been saved ${l._count.savedBy} time${l._count.savedBy === 1 ? "" : "s"} so far.`,
      `Want more buyers to see it? Feature it in Hot Listings for ${money(BOOSTS.FEATURED.cents, true)} to show it on the home page and the first page of search.`,
    ],
    cta: { label: "View your listing", url: `${appUrl()}/listing/${l.id}` },
  });
}

/** New message in a conversation: tell the other person (at most one email per conversation every 15 minutes). */
export async function notifyNewMessage(messageId: string) {
  const m = await db.message.findUnique({ where: { id: messageId }, include: { sender: true, thread: { include: { listing: true } } } });
  if (!m) return;
  const t = m.thread;
  const recipientId = m.senderId === t.buyerId ? t.sellerId : t.buyerId;
  const preview = m.body.length > 280 ? m.body.slice(0, 277) + "…" : m.body;
  return deliver({
    userId: recipientId, kind: "MESSAGE", logKey: `message:${t.id}:${recipientId}`, withinMinutes: MESSAGE_QUIET_MINUTES,
    subject: `New message about ${t.listing.title}`,
    heading: `${firstName(m.sender)} sent you a message`,
    lines: [`About: ${t.listing.title} (${money(t.listing.priceCents)})`, `"${preview}"`],
    cta: { label: "Reply", url: `${appUrl()}/messages/${t.id}` },
  });
}

/** A buyer paid to contact the seller: tell the seller to expect a message or call. */
export async function notifyContactUnlocked(threadId: string) {
  const t = await db.thread.findUnique({ where: { id: threadId }, include: { buyer: true, listing: true } });
  if (!t) return;
  return deliver({
    userId: t.sellerId, kind: "UNLOCK", logKey: `unlock:${t.id}`,
    subject: `A buyer is interested in ${t.listing.title}`,
    heading: "A buyer wants to talk",
    lines: [
      `${firstName(t.buyer)} unlocked your contact details for "${t.listing.title}" and can now message or call you.`,
      "Quick replies sell trucks. Keep an eye on your messages.",
    ],
    cta: { label: "Open messages", url: `${appUrl()}/messages/${t.id}` },
  });
}

/** Payment went through and the listing is live: send a receipt. */
export async function notifyListingPublished(purchaseId: string) {
  const p = await db.purchase.findUnique({ where: { id: purchaseId }, include: { listing: true } });
  if (!p?.listing) return;
  const l = p.listing;
  return deliver({
    userId: p.userId, kind: "PUBLISHED", logKey: `published:${p.id}`,
    subject: `Your listing is live: ${l.title}`,
    heading: "Your listing is live",
    lines: [
      `"${l.title}" is now visible to buyers${l.expiresAt ? ` until ${l.expiresAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}` : ""}.`,
      `Amount paid: ${money(p.amountCents, true)}.`,
      "We'll email you when someone saves it or sends a message.",
    ],
    cta: { label: "View your listing", url: `${appUrl()}/listing/${l.id}` },
  });
}

/** Daily: remind sellers 3 days before a listing expires (once per expiry date). */
export async function notifyExpiringListings(now = new Date()) {
  const soon = await db.listing.findMany({
    where: { status: "ACTIVE", expiresAt: { gt: now, lte: new Date(now.getTime() + 3 * 86_400_000) } },
  });
  let sent = 0;
  for (const l of soon) {
    const days = Math.max(1, Math.ceil((l.expiresAt!.getTime() - now.getTime()) / 86_400_000));
    const ok = await deliver({
      userId: l.sellerId, kind: "EXPIRING", logKey: `expiring:${l.id}:${l.expiresAt!.toISOString()}`,
      subject: `Your listing expires in ${days} day${days === 1 ? "" : "s"}: ${l.title}`,
      heading: "Your listing is about to expire",
      lines: [
        `"${l.title}" comes down in ${days} day${days === 1 ? "" : "s"}.`,
        "Extend it now to keep it in front of buyers. If it sold, you can mark it sold instead.",
      ],
      cta: { label: "Extend listing", url: `${appUrl()}/sell/${l.id}/publish` },
    }).catch((e) => (console.error("[notify] expiring", e), false));
    if (ok) sent++;
  }
  return { checked: soon.length, sent };
}
