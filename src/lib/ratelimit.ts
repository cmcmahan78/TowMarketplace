// Simple shared rate limits (stored in the database so they work across Vercel's servers).
import { headers } from "next/headers";
import { db } from "./db";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim();
}

/** Records an attempt for each key and returns false if any key is over its limit. */
export async function allow(limits: { key: string; max: number; windowMinutes: number }[]): Promise<boolean> {
  const now = Date.now();
  for (const l of limits) {
    const n = await db.rateEvent.count({ where: { key: l.key, createdAt: { gt: new Date(now - l.windowMinutes * 60_000) } } });
    if (n >= l.max) return false;
  }
  await db.rateEvent.createMany({ data: limits.map((l) => ({ key: l.key })) });
  return true;
}

/** Old attempts are only needed for the longest window (1 day); the daily job clears the rest. */
export async function pruneRateEvents() {
  const { count } = await db.rateEvent.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 2 * 86_400_000) } } });
  return count;
}

export const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";
