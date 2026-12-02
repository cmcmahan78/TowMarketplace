import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money } from "@/lib/pricing";
import { sendMessage } from "@/app/actions/messages";
import ScrollToLatest from "@/components/ScrollToLatest";
import { ArrowLeft, Phone, SendHorizontal } from "lucide-react";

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
    <div className="mx-auto max-w-3xl px-4 pt-4 sm:py-8">
      {sp.new && <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-900">Contact unlocked. Say hello to the seller.</p>}
      <Link href="/messages" className="inline-flex items-center gap-1 text-sm text-black/60 hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden />All messages</Link>
      <div className="card sticky top-[4.3rem] z-10 mt-2 flex items-center gap-3 p-3 sm:static sm:p-4">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{other.companyName || other.name}</p>
          <Link href={`/listing/${t.listing.id}`} className="block truncate text-sm text-black/60 hover:underline">
            {t.listing.title} · {money(t.listing.priceCents)}
          </Link>
        </div>
        {isBuyer && other.phone && <a href={`tel:${other.phone}`} className="btn-ghost w-11 px-0 sm:w-auto sm:px-4" aria-label={`Call ${other.phone}`}><Phone className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">{other.phone}</span></a>}
      </div>
      <div className="mt-4 space-y-2 pb-4">
        {t.messages.map((m) => (
          <div key={m.id} className={`flex ${m.senderId === user.id ? "justify-end" : ""}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.senderId === user.id ? "bg-navy text-white" : "bg-white border border-black/10"}`}>
              <p className="whitespace-pre-line">{m.body}</p>
              <p className="mt-1 text-[10px] opacity-60">{m.createdAt.toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>
      <ScrollToLatest count={t.messages.length} />
      <div className="h-24 sm:hidden" aria-hidden />
      <form action={sendMessage} className="fixed inset-x-0 bottom-0 z-30 flex items-end gap-2 border-t border-black/10 bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:rounded-xl sm:border sm:p-3">
        <input type="hidden" name="threadId" value={t.id} />
        <textarea name="body" required rows={1} className="input max-h-40 flex-1 resize-none [field-sizing:content]" placeholder={isBuyer ? "Is it still available? Any issues with the wheel-lift?" : "Write a reply…"} />
        <button className="btn-primary w-11 px-0 sm:w-auto sm:px-4" aria-label="Send"><SendHorizontal className="h-5 w-5" aria-hidden /><span className="hidden sm:inline">Send</span></button>
      </form>
    </div>
  );
}
