import Link from "next/link";
import type { Listing } from "@prisma/client";
import { money } from "@/lib/pricing";
import { categoryName } from "@/lib/catalog";
import { photosOf, tier } from "@/lib/listings";
import { DealerBadge, HotBadge, TrendingBadge } from "./Badges";
import SaveButton from "./SaveButton";

export default function ListingCard({ l, saved = false, back = "/browse", trending = false }: { l: Listing; saved?: boolean; back?: string; trending?: boolean }) {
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
    <div className="relative">
    <Link
      href={`/listing/${l.id}`}
      className={`card group block overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg ${
        t === 1 ? "ring-2 ring-brand" : ""
      }`}
    >
      <div className="relative aspect-[4/3] bg-navy-soft">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={l.title} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-white/40">No photo</div>
        )}
        <span className="absolute left-2 top-2 rounded bg-navy/85 px-2 py-1 text-sm font-bold text-white">
          {money(l.priceCents)}
        </span>
        <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
          {t >= 1 && <HotBadge />}
          {trending && <TrendingBadge />}
          {l.isDealer && <DealerBadge />}
        </div>
      </div>
      <div className="p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{categoryName(l.category)}</p>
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
    {/* Heart sits over the photo, outside the link so it can be its own button */}
    <div className="pointer-events-none absolute inset-x-0 top-0 hidden aspect-[4/3] md:block">
      <div className="pointer-events-auto absolute bottom-3 right-3"><SaveButton listingId={l.id} saved={saved} back={back} /></div>
    </div>
    </div>
  );
}
