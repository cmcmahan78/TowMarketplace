import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money } from "@/lib/pricing";
import { demoPaymentsAllowed, describe } from "@/lib/payments";
import { demoPay } from "@/app/actions/checkout";

export default async function DemoCheckout({ searchParams }: { searchParams: Promise<{ pid?: string }> }) {
  if (!demoPaymentsAllowed()) redirect("/");
  const { pid } = await searchParams;
  const user = await requireUser();
  const p = pid ? await db.purchase.findUnique({ where: { id: pid }, include: { listing: true } }) : null;
  if (!p || p.userId !== user.id) notFound();
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6">
        <p className="rounded bg-blue-100 p-2 text-xs font-semibold text-blue-900">DEMO PAYMENT MODE: add STRIPE_SECRET_KEY to .env to take real payments.</p>
        <h1 className="display mt-4 text-3xl font-bold">Checkout</h1>
        <p className="mt-2 text-sm">{describe(p.kind, p.option, p.listing?.title)}</p>
        <p className="display mt-2 text-5xl font-extrabold">{money(p.amountCents)}{p.kind === "DEALER" && <span className="text-xl"> / mo</span>}</p>
        {p.status === "PAID" ? (
          <p className="mt-4 text-green-700">Already paid.</p>
        ) : (
          <form action={demoPay} className="mt-6">
            <input type="hidden" name="pid" value={p.id} />
            <button className="btn-primary w-full">Simulate successful payment</button>
          </form>
        )}
      </div>
    </div>
  );
}
