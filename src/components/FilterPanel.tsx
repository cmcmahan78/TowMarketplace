"use client";
import { useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

// Desktop: filters sit in the sidebar. Phone: a "Filters" button opens them full screen.
export default function FilterPanel({ active, children }: { active: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost lg:hidden">
        <SlidersHorizontal className="h-4 w-4" aria-hidden />Filters{active > 0 && <span className="rounded-full bg-brand px-1.5 text-xs text-white">{active}</span>}
      </button>
      <div className={`${open ? "fixed inset-0 z-50 block overflow-y-auto bg-[#f5f8fc] px-4 pt-4" : "hidden"} lg:static lg:block lg:overflow-visible lg:bg-transparent lg:p-0`}
        role={open ? "dialog" : undefined} aria-modal={open || undefined} aria-label="Filters">
        <div className="mb-3 flex items-center justify-between lg:hidden">
          <p className="display text-3xl font-bold">Filters</p>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="flex h-11 w-11 items-center justify-center rounded-full bg-white ring-1 ring-black/10">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </>
  );
}
