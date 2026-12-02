import Link from "next/link";
import type { Metadata } from "next";
import { parseFilters, savedIds, searchListings } from "@/lib/listings";
import { currentUser } from "@/lib/auth";
import { trendingIds } from "@/lib/trending";
import { BODY_MAKES, CATEGORIES, TRUCK_MAKES, US_STATES, categoryName } from "@/lib/catalog";
import ListingCard from "@/components/ListingCard";
import FilterPanel from "@/components/FilterPanel";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Browse tow trucks for sale" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Browse({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  const res = await searchListings(f);
  const [saved, trending] = await Promise.all([savedIds((await currentUser())?.id), trendingIds()]);
  const activeFilters = ["category", "make", "bodyMake", "state", "minPrice", "maxPrice", "minYear", "maxYear", "maxMileage", "cdl", "condition", "trades"]
    .filter((k) => typeof sp[k] === "string" && sp[k]).length;
  const qs = (patch: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) p.set(k, v);
    for (const [k, v] of Object.entries(patch)) (v === undefined || v === "" ? p.delete(k) : p.set(k, String(v)));
    return `/browse?${p}`;
  };
  const sel = (name: string, value: string | undefined, options: [string, string][], placeholder: string) => (
    <select name={name} defaultValue={value ?? ""} className="input">
      <option value="">{placeholder}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="display text-3xl font-bold sm:text-4xl">{f.category ? categoryName(f.category) : "Tow trucks & equipment for sale"}</h1>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-black/60">{res.total.toLocaleString()} listing{res.total === 1 ? "" : "s"}</p>
      </div>

      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-[280px_1fr] lg:gap-6">
        <div className="flex gap-2 lg:sticky lg:top-24 lg:block lg:h-fit">
          <form action="/browse" className="flex min-w-0 flex-1 lg:hidden">
          {Object.entries(sp).filter(([k, v]) => k !== "q" && k !== "page" && typeof v === "string" && v).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v as string} />
          ))}
          <input name="q" defaultValue={f.q} placeholder="Search trucks & equipment" className="input flex-1" enterKeyHint="search" />
        </form>
        <FilterPanel active={activeFilters}>
        <form className="card space-y-3 p-4 pb-0 lg:pb-4">
          <div><label className="label">Keywords</label><input name="q" defaultValue={f.q} className="input" placeholder="e.g. 21 ft Jerr-Dan" /></div>
          <div><label className="label">Category</label>{sel("category", f.category, CATEGORIES.map((c) => [c.slug, c.name]), "All categories")}</div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label">Min $</label><input name="minPrice" defaultValue={f.minPrice} inputMode="numeric" className="input" /></div>
            <div><label className="label">Max $</label><input name="maxPrice" defaultValue={f.maxPrice} inputMode="numeric" className="input" /></div>
            <div><label className="label">Year from</label><input name="minYear" defaultValue={f.minYear} inputMode="numeric" className="input" /></div>
            <div><label className="label">Year to</label><input name="maxYear" defaultValue={f.maxYear} inputMode="numeric" className="input" /></div>
          </div>
          <div><label className="label">Max miles</label><input name="maxMileage" defaultValue={f.maxMileage} inputMode="numeric" className="input" /></div>
          <div><label className="label">Chassis make</label>{sel("make", f.make, TRUCK_MAKES.map((m) => [m, m]), "Any")}</div>
          <div><label className="label">Body / bed make</label>{sel("bodyMake", f.bodyMake, BODY_MAKES.map((m) => [m, m]), "Any")}</div>
          <div><label className="label">State</label>{sel("state", f.state, US_STATES.map((s) => [s, s]), "Anywhere")}</div>
          <div><label className="label">CDL</label>{sel("cdl", f.cdl, [["no", "Non-CDL only"], ["yes", "CDL required"]], "Either")}</div>
          <div><label className="label">Condition</label>{sel("condition", f.condition, [["NEW", "New"], ["USED", "Used"], ["FOR_PARTS", "For parts / project"]], "Any")}</div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="trades" value="1" defaultChecked={f.trades} /> Open to trades</label>
          <input type="hidden" name="sort" value={f.sort} />
          <div className="sticky bottom-0 -mx-4 flex gap-2 border-t border-black/10 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:border-0 lg:p-0 lg:pt-1">
            <button className="btn-dark flex-1">Show results</button>
            <Link href="/browse" className="btn-ghost">Reset</Link>
          </div>
        </form>
        </FilterPanel>
        </div>

        <div className="min-w-0">
          <div className="-mx-4 mb-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 text-sm [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
            <span className="hidden text-black/60 lg:inline">Sort:</span>
            {([["best", "Best match"], ["newest", "Newest"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"], ["year_desc", "Year (newest)"], ["miles_asc", "Lowest miles"]] as const).map(([v, l]) => (
              <Link key={v} href={qs({ sort: v, page: undefined })}
                className={`flex-none whitespace-nowrap rounded-full border px-3 py-2 lg:py-1 ${f.sort === v ? "border-navy bg-navy text-white" : "border-black/15 bg-white hover:bg-black/5"}`}>{l}</Link>
            ))}
          </div>
          {res.items.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {res.items.map((l) => <ListingCard key={l.id} l={l} saved={saved.has(l.id)} back={qs({})} trending={trending.has(l.id)} />)}
            </div>
          ) : (
            <div className="card p-10 text-center text-black/60">No listings match those filters. Try widening your search.</div>
          )}
          {res.pages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              {res.page > 1 && <Link href={qs({ page: res.page - 1 })} className="btn-ghost"><ChevronLeft className="h-4 w-4" aria-hidden />Prev</Link>}
              <span className="text-sm text-black/60">Page {res.page} of {res.pages}</span>
              {res.page < res.pages && <Link href={qs({ page: res.page + 1 })} className="btn-ghost">Next<ChevronRight className="h-4 w-4" aria-hidden /></Link>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
