import { NextResponse } from "next/server";
import { notifyExpiringListings } from "@/lib/notify";
import { pruneRateEvents } from "@/lib/ratelimit";
import { db } from "@/lib/db";

// Runs once a day (see vercel.json). Vercel sends "Authorization: Bearer $CRON_SECRET".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const expiring = await notifyExpiringListings();
  const prunedAttempts = await pruneRateEvents();
  const { count: prunedResets } = await db.passwordReset.deleteMany({ where: { expiresAt: { lt: new Date(Date.now() - 7 * 86_400_000) } } });
  return NextResponse.json({ ...expiring, prunedAttempts, prunedResets });
}
