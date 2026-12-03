import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/auth";
import { money } from "@/lib/pricing";
import { setListingStatus } from "@/app/actions/listings";
import { resolveReports } from "@/app/actions/reports";
import { REPORT_REASONS, type ReportReason } from "@/lib/reports";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function Admin() {
  const user = await requireUser("/admin");
  if (!isAdmin(user.email)) notFound();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [users, live, revenue, byKind, recent, openReports] = await Promise.all([
    db.user.count(),
    db.listing.count({ where: { status: "ACTIVE", expiresAt: { gt: new Date() } } }),
    db.purchase.aggregate({ where: { status: "PAID", paidAt: { gt: since } }, _sum: { amountCents: true } }),
    db.purchase.groupBy({ by: ["kind"], where: { status: "PAID", paidAt: { gt: since } }, _sum: { amountCents: true }, _count: true }),
    db.listing.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { seller: true } }),
    db.report.findMany({ where: { status: "OPEN" }, orderBy: { createdAt: "desc" }, include: { listing: { include: { seller: true } }, reporter: true } }),
  ]);
  const byListing = new Map<string, typeof openReports>();
  for (const r of openReports) byListing.set(r.listingId, [...(byListing.get(r.listingId) ?? []), r]);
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
      <h2 id="reports" className="display mt-8 scroll-mt-24 text-2xl font-bold">Reported listings {byListing.size > 0 && <span className="rounded-full bg-red-600 px-2 text-base text-white">{byListing.size}</span>}</h2>
      {byListing.size === 0 ? (
        <p className="card mt-2 p-4 text-sm text-black/60">No open reports.</p>
      ) : (
        <div className="mt-2 space-y-3">
          {[...byListing.values()].map((rs) => {
            const l = rs[0].listing;
            return (
              <div key={l.id} className="card p-4">
                <div className="flex flex-wrap items-baseline gap-2">
                  <Link href={`/listing/${l.id}`} className="font-semibold hover:underline">{l.title}</Link>
                  <span className="text-sm text-black/50">{money(l.priceCents)} · seller {l.seller.email} · {l.status}</span>
                  <span className="ml-auto rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">{rs.length} report{rs.length === 1 ? "" : "s"}</span>
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  {rs.map((r) => (
                    <li key={r.id}><b>{REPORT_REASONS[r.reason as ReportReason] ?? r.reason}</b>{r.details && <>: {r.details}</>} <span className="text-black/45">({r.reporter.email}, {r.createdAt.toLocaleDateString()})</span></li>
                  ))}
                </ul>
                <div className="mt-3 flex gap-2">
                  <form action={resolveReports}><input type="hidden" name="listingId" value={l.id} /><input type="hidden" name="action" value="remove" /><button className="btn bg-red-600 text-white hover:bg-red-700">Remove listing</button></form>
                  <form action={resolveReports}><input type="hidden" name="listingId" value={l.id} /><input type="hidden" name="action" value="dismiss" /><button className="btn-ghost">Dismiss reports</button></form>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
