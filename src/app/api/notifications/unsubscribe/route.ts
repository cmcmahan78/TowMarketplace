import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { userFromUnsubscribeToken } from "@/lib/notify";

const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

// POST only: from the confirm button on /unsubscribe, or a mail app's one-click unsubscribe.
// (A plain link visit never unsubscribes, because email scanners open links automatically.)
export async function POST(req: Request) {
  const userId = await userFromUnsubscribeToken(new URL(req.url).searchParams.get("t") || "");
  if (userId) await db.user.updateMany({ where: { id: userId }, data: { emailNotifications: false } });
  return NextResponse.redirect(`${appUrl()}/unsubscribed${userId ? "" : "?invalid=1"}`, 303);
}
