"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function toggleSave(fd: FormData) {
  const listingId = String(fd.get("listingId"));
  const back = String(fd.get("back") || `/listing/${listingId}`);
  const user = await requireUser(back.startsWith("/") ? back : "/saved");
  const key = { userId_listingId: { userId: user.id, listingId } };
  const existing = await db.savedListing.findUnique({ where: key });
  if (existing) await db.savedListing.delete({ where: key });
  else if (await db.listing.findUnique({ where: { id: listingId }, select: { id: true } }))
    await db.savedListing.create({ data: { userId: user.id, listingId } });
  revalidatePath("/", "layout");
}
