import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money } from "@/lib/pricing";
import { sendMessage } from "@/app/actions/messages";

export const dynamic = "force-dynamic";

export default async function ThreadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/messages/${id}`);
  const t = await db.thread.findUnique({
    where: { id },
    include: { listing: true, buyer: true, seller: true, messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!t || (t.buyerId !== user.id && t.sellerId !== user.id)) notFound();
  await db.message.updateMany({ where: { threadId: id, senderId: { not: user.id }, readAt: null }, data: { readAt: new Date() } });
  const isBuyer = t.buyerId === user.id;
  const other = isBuyer ? t.seller : t.buyer;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {sp.new && <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-900">Contact unlocked. Say hello to the seller.</p>}
      <Link href="/messages" className="text-sm text-black/60 hover:underline">← All messages</Link>
      <div className="card mt-2 flex items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{other.companyName || other.name}</p>
          <Link href={`/listing/${t.listing.id}`} className="block truncate text-sm text-black/60 hover:underline">
            {t.listing.title} · {money(t.listing.priceCents)}
          </Link>
        </div>
        {isBuyer && other.phone && <a href={`tel:${other.phone}`} className="btn-ghost">📞 {other.phone}</a>}
      </div>
      <div className="mt-4 space-y-2">
        {t.messages.map((m) => (
          <div key={m.id} className={`flex ${m.senderId === user.id ? "justify-end" : ""}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.senderId === user.id ? "bg-navy text-white" : "bg-white border border-black/10"}`}>
              <p className="whitespace-pre-line">{m.body}</p>
              <p className="mt-1 text-[10px] opacity-60">{m.createdAt.toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>
      <form action={sendMessage} className="mt-4 flex gap-2">
        <input type="hidden" name="threadId" value={t.id} />
        <textarea name="body" required rows={2} className="input flex-1" placeholder={isBuyer ? "Is it still available? Any issues with the wheel-lift?" : "Write a reply…"} />
        <button className="btn-primary">Send</button>
      </form>
    </div>
  );
}
