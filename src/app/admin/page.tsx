import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/auth";
import { money } from "@/lib/pricing";
import { setListingStatus } from "@/app/actions/listings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function Admin() {
  const user = await requireUser("/admin");
  if (!isAdmin(user.email)) notFound();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [users, live, revenue, byKind, recent] = await Promise.all([
    db.user.count(),
    db.listing.count({ where: { status: "ACTIVE", expiresAt: { gt: new Date() } } }),
    db.purchase.aggregate({ where: { status: "PAID", paidAt: { gt: since } }, _sum: { amountCents: true } }),
    db.purchase.groupBy({ by: ["kind"], where: { status: "PAID", paidAt: { gt: since } }, _sum: { amountCents: true }, _count: true }),
    db.listing.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { seller: true } }),
  ]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="display text-4xl font-bold">Admin</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="card p-4"><p className="label">Users</p><p className="display text-4xl font-bold">{users}</p></div>
        <div className="card p-4"><p className="label">Live listings</p><p className="display text-4xl font-bold">{live}</p></div>
        <div className="card p-4"><p className="label">Revenue, last 30 days</p><p className="display text-4xl font-bold">{money(revenue._sum.amountCents ?? 0)}</p></div>
      </div>
      <div className="card mt-3 flex flex-wrap gap-4 p-4 text-sm">
        {byKind.map((k) => <span key={k.kind}><b>{k.kind}</b>: {k._count} · {money(k._sum.amountCents ?? 0)}</span>)}
      </div>
      <h2 className="display mt-8 text-2xl font-bold">Recent listings</h2>
      <div className="card mt-2 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <tbody>
            {recent.map((l) => (
              <tr key={l.id} className="border-b border-black/5">
                <td className="p-2"><Link href={`/listing/${l.id}`} className="font-medium hover:underline">{l.title}</Link><br /><span className="text-black/50">{l.seller.email}</span></td>
                <td className="p-2">{money(l.priceCents)}</td>
                <td className="p-2">{l.status}</td>
                <td className="p-2 text-right">
                  {l.status !== "REMOVED" ? (
                    <form action={setListingStatus}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="REMOVED" /><button className="text-red-700 underline">Remove</button></form>
                  ) : (
                    <form action={setListingStatus}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="ACTIVE" /><button className="underline">Restore</button></form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
