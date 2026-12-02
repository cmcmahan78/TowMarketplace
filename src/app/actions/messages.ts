"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function sendMessage(fd: FormData) {
  const user = await requireUser("/messages");
  const threadId = String(fd.get("threadId"));
  const body = String(fd.get("body") || "").trim().slice(0, 4000);
  if (!body) return;
  const t = await db.thread.findUnique({ where: { id: threadId } });
  if (!t || (t.buyerId !== user.id && t.sellerId !== user.id)) return;
  await db.$transaction([
    db.message.create({ data: { threadId, senderId: user.id, body } }),
    db.thread.update({ where: { id: threadId }, data: { updatedAt: new Date() } }),
  ]);
  revalidatePath(`/messages/${threadId}`);
}
