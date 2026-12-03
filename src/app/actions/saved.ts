"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { later, notifyListingSaved } from "@/lib/notify";
import { allow } from "@/lib/ratelimit";

export async function toggleSave(fd: FormData) {
  const listingId = String(fd.get("listingId"));
  const back = String(fd.get("back") || `/listing/${listingId}`);
  const user = await requireUser(back.startsWith("/") ? back : "/saved");
  const key = { userId_listingId: { userId: user.id, listingId } };
  if (!(await allow([{ key: `save:user:${user.id}`, max: 60, windowMinutes: 10 }]))) return;
  const existing = await db.savedListing.findUnique({ where: key });
  if (existing) await db.savedListing.delete({ where: key });
  else if (await db.listing.findUnique({ where: { id: listingId }, select: { id: true } })) {
    await db.savedListing.create({ data: { userId: user.id, listingId } });
    later(() => notifyListingSaved(listingId, user.id));
  }
  revalidatePath("/", "layout");
}
