import { BadgeCheck, Flame, TrendingUp } from "lucide-react";

export function HotBadge({ label = "Hot" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-xs font-bold text-white shadow-sm">
      <Flame className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />{label}
    </span>
  );
}

export function DealerBadge({ dark = false }: { dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold shadow-sm ${dark ? "bg-navy text-white" : "bg-white text-navy"}`}>
      <BadgeCheck className="h-3.5 w-3.5 text-brand" strokeWidth={2.5} aria-hidden />Dealer
    </span>
  );
}

/** Organic badge: earned by attention (views, saves, inquiries), never bought. */
export function TrendingBadge({ label = "Trending" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white shadow-sm">
      <TrendingUp className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />{label}
    </span>
  );
}
