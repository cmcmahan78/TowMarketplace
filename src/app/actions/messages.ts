"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { later, notifyNewMessage } from "@/lib/notify";

export async function sendMessage(fd: FormData) {
  const user = await requireUser("/messages");
  const threadId = String(fd.get("threadId"));
  const body = String(fd.get("body") || "").trim().slice(0, 4000);
  if (!body) return;
  const t = await db.thread.findUnique({ where: { id: threadId } });
  if (!t || (t.buyerId !== user.id && t.sellerId !== user.id)) return;
  const [msg] = await db.$transaction([
    db.message.create({ data: { threadId, senderId: user.id, body } }),
    db.thread.update({ where: { id: threadId }, data: { updatedAt: new Date() } }),
  ]);
  later(() => notifyNewMessage(msg.id));
  revalidatePath(`/messages/${threadId}`);
}
