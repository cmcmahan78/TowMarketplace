import Link from "next/link";
import type { Listing } from "@prisma/client";
import { money } from "@/lib/pricing";
import { categoryName } from "@/lib/catalog";
import { photosOf, tier } from "@/lib/listings";

export default function ListingCard({ l }: { l: Listing }) {
  const photo = photosOf(l)[0];
  const t = tier(l);
  const chips = [
    l.bodyMake,
    l.towCapacityLbs ? `${(l.towCapacityLbs / 1000).toLocaleString()}k lb capacity` : null,
    l.bedLengthFt ? `${l.bedLengthFt}' bed` : null,
    l.engine,
    l.cdlRequired === false ? "Non-CDL" : l.cdlRequired ? "CDL" : null,
  ].filter(Boolean) as string[];

  return (
    <Link
      href={`/listing/${l.id}`}
      className={`card group block overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg ${
        t === 2 ? "ring-2 ring-amber-brand" : ""
      }`}
    >
      <div className="relative aspect-[4/3] bg-steel">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={l.title} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-white/40">No photo</div>
        )}
        <span className="absolute left-2 top-2 rounded bg-ink/85 px-2 py-1 text-sm font-bold text-white">
          {money(l.priceCents)}
        </span>
        <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
          {t === 2 && <span className="rounded bg-amber-brand px-2 py-0.5 text-xs font-bold text-ink">⬆ TOP PICK</span>}
          {t >= 1 && <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white">🔥 Hot</span>}
          {l.isDealer && <span className="rounded bg-white px-2 py-0.5 text-xs font-bold text-ink">✓ Dealer</span>}
        </div>
      </div>
      <div className="p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-deep">{categoryName(l.category)}</p>
        <h3 className="mt-0.5 line-clamp-1 font-semibold group-hover:underline">{l.title}</h3>
        <p className="mt-0.5 text-sm text-black/60">
          {l.city}, {l.state}
          {l.mileage != null && ` · ${l.mileage.toLocaleString()} mi`}
          {l.openToTrades && " · Open to trades"}
        </p>
        {chips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {chips.slice(0, 4).map((c) => (
              <span key={c} className="rounded border border-black/10 bg-black/[.03] px-1.5 py-0.5 text-xs text-black/70">{c}</span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
