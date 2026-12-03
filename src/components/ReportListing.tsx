"use client";
import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Flag } from "lucide-react";
import { reportListing } from "@/app/actions/reports";
import { REPORT_REASONS } from "@/lib/reports";

const REASONS = Object.entries(REPORT_REASONS);

export default function ReportListing({ listingId, loggedIn }: { listingId: string; loggedIn: boolean }) {
  const [state, action, pending] = useActionState(reportListing, undefined);
  if (state?.done)
    return <p className="flex items-center gap-2 px-1 text-sm text-green-800"><CheckCircle2 className="h-4 w-4" aria-hidden />Thanks. We&apos;ll review this listing.</p>;
  if (!loggedIn)
    return (
      <Link href={`/login?next=${encodeURIComponent(`/listing/${listingId}`)}`} className="inline-flex items-center gap-1.5 px-1 text-sm text-black/50 hover:text-black/80">
        <Flag className="h-4 w-4" aria-hidden />Report this listing
      </Link>
    );
  return (
    <details className="group px-1 text-sm">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-black/50 hover:text-black/80 [&::-webkit-details-marker]:hidden">
        <Flag className="h-4 w-4" aria-hidden />Report this listing
      </summary>
      <form action={action} className="card mt-2 space-y-3 p-4">
        <input type="hidden" name="listingId" value={listingId} />
        <fieldset className="space-y-1.5">
          <legend className="mb-1 font-semibold">What&apos;s wrong with it?</legend>
          {REASONS.map(([v, l]) => (
            <label key={v} className="flex min-h-9 items-center gap-2"><input type="radio" name="reason" value={v} required className="h-4 w-4 accent-[#1d5bd8]" />{l}</label>
          ))}
        </fieldset>
        <div>
          <label className="label" htmlFor={`rd-${listingId}`}>Details (optional)</label>
          <textarea id={`rd-${listingId}`} name="details" rows={3} maxLength={1000} className="input" placeholder="Anything that helps us check it" />
        </div>
        {state?.error && <p role="alert" className="rounded bg-red-100 p-2 text-red-800">{state.error}</p>}
        <button disabled={pending} className="btn-dark w-full">{pending ? "Sending…" : "Send report"}</button>
      </form>
    </details>
  );
}
