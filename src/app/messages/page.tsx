import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

export default async function Inbox() {
  const user = await requireUser("/messages");
  const threads = await db.thread.findMany({
    where: { OR: [{ buyerId: user.id }, { sellerId: user.id }] },
    include: { listing: true, buyer: true, seller: true, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="display text-4xl font-bold">Messages</h1>
      <div className="mt-4 space-y-2">
        {threads.length === 0 && <p className="card p-8 text-center text-black/60">No conversations yet.</p>}
        {threads.map((t) => {
          const other = t.buyerId === user.id ? t.seller : t.buyer;
          const last = t.messages[0];
          const unread = last && last.senderId !== user.id && !last.readAt;
          return (
            <Link key={t.id} href={`/messages/${t.id}`} className="card block p-4 hover:border-amber-brand">
              <div className="flex items-center gap-2">
                <p className="font-semibold">{other.companyName || other.name}</p>
                <span className="text-xs text-black/50">{t.buyerId === user.id ? "Seller" : "Buyer"}</span>
                {unread && <span className="ml-auto h-2.5 w-2.5 rounded-full bg-amber-brand" />}
              </div>
              <p className="text-sm text-black/60">{t.listing.title}</p>
              <p className="mt-1 truncate text-sm">{last ? last.body : <i className="text-black/40">No messages yet</i>}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
