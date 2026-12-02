import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";

// Counts a listing view. Called from the browser (so search-engine bots that don't run
// JavaScript aren't counted), once per browsing session, and never for the seller.
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [l, user] = await Promise.all([
    db.listing.findUnique({ where: { id }, select: { id: true, sellerId: true, status: true, expiresAt: true } }),
    currentUser(),
  ]);
  if (!l || l.status !== "ACTIVE" || !l.expiresAt || l.expiresAt <= new Date() || user?.id === l.sellerId)
    return new NextResponse(null, { status: 204 });
  const day = new Date(new Date().toISOString().slice(0, 10)); // today (UTC)
  await db.$transaction([
    db.listing.update({ where: { id }, data: { views: { increment: 1 } } }),
    db.listingDailyStat.upsert({
      where: { listingId_day: { listingId: id, day } },
      create: { listingId: id, day, views: 1 },
      update: { views: { increment: 1 } },
    }),
  ]);
  return new NextResponse(null, { status: 204 });
}
