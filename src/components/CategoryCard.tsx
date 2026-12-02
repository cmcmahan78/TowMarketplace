import Link from "next/link";
import { Briefcase, ChevronRight, Cog, KeyRound, Layers, Link2, Siren } from "lucide-react";
import type { CATEGORIES } from "@/lib/catalog";

type Cat = (typeof CATEGORIES)[number];
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" } as const;

// Custom tow-truck icons (24×24 line style, drawn to match Lucide).
function TruckIcon({ kind }: { kind: string }) {
  const wheels = (xs: number[]) => xs.map((x) => <circle key={x} cx={x} cy="18" r="1.8" {...S} />);
  switch (kind) {
    case "rollback":
      return (<svg viewBox="1 2 22 20" className="h-7 w-7"><path d="M2.5 13.5 13 10.8" {...S} strokeWidth={2.2} /><path d="M3 16.2h10.5M13.5 16.2V8.5h4.2l3.3 4v3.7h-1" {...S} /><path d="M15.5 10.5h1.6l1.6 2h-3.2z" {...S} strokeWidth={1.3} />{wheels([6.5, 17])}</svg>);
    case "wreckerLight":
      return (<svg viewBox="1 2 22 20" className="h-7 w-7"><path d="M3 16.2v-3h8.5M11.5 16.2V9.5h4.5l3.5 3.8v2.9h-1M3 16.2h3M9 16.2h5" {...S} /><path d="M8 13.2 4.5 6.5" {...S} strokeWidth={2} /><path d="M4.5 6.5v4.3m0 0a1.3 1.3 0 1 1-1.3 1.3" {...S} strokeWidth={1.4} />{wheels([7.5, 16.5])}</svg>);
    case "wreckerMedium":
      return (<svg viewBox="1 2 22 20" className="h-7 w-7"><path d="M2.5 16.2v-4.4h9.5M12 16.2V8h4.5l4 4.5v3.7h-1M2.5 16.2h2.3M8.3 16.2h6.4" {...S} /><path d="M8.5 11.8 4 4.5h3" {...S} strokeWidth={2} /><path d="M4 4.5v5" {...S} strokeWidth={1.4} /><path d="M2.5 14.5H1" {...S} strokeWidth={2} />{wheels([6.5, 17])}</svg>);
    case "wreckerHeavy":
      return (<svg viewBox="1 2 22 20" className="h-7 w-7"><path d="M1.5 16.2V11h11M12.5 16.2V7h4.2l4.3 5v4.2h-1M10.3 16.2h4.5" {...S} /><path d="M11 11 3.5 4.5" {...S} strokeWidth={2.4} /><path d="M3.5 4.5v4.5" {...S} strokeWidth={1.4} />{wheels([4.5, 8.3, 17.7])}</svg>);
    case "rotator":
      return (<svg viewBox="1 2 22 20" className="h-7 w-7"><path d="M2 16.2h19.5" {...S} /><circle cx="11" cy="12.8" r="1.7" {...S} /><path d="M12.2 11.6 20 4.5" {...S} strokeWidth={2.2} /><path d="M20 4.5v5" {...S} strokeWidth={1.4} /><path d="M4.2 11.2a6 6 0 0 1 3-4.6M7.2 6.6l-.3 2.1M7.2 6.6l-2 .1" {...S} strokeWidth={1.5} />{wheels([5, 8.8, 18])}</svg>);
    case "carrier":
      return (<svg viewBox="1 2 22 20" className="h-7 w-7"><path d="M2 9.8 15.5 7.5M2 15.5h13.5M15.5 15.5V7h3.5l3 4v4.5" {...S} /><rect x="4" y="4.8" width="7" height="2.8" rx="1.2" transform="rotate(-9.5 7.5 6.2)" {...S} strokeWidth={1.4} /><rect x="4" y="11.3" width="7.5" height="2.8" rx="1.2" {...S} strokeWidth={1.4} />{wheels([5, 18])}</svg>);
    default:
      return null;
  }
}

const LUCIDE: Record<string, typeof Siren> = { repo: KeyRound, bodies: Layers, gear: Link2, lights: Siren, parts: Cog, business: Briefcase };

// Full class strings per color so Tailwind can see them.
const COLORS: Record<string, { tile: string; glow: string }> = {
  blue: { tile: "bg-blue-50 text-blue-600 ring-blue-200", glow: "bg-blue-400" },
  sky: { tile: "bg-sky-50 text-sky-600 ring-sky-200", glow: "bg-sky-400" },
  indigo: { tile: "bg-indigo-50 text-indigo-600 ring-indigo-200", glow: "bg-indigo-400" },
  violet: { tile: "bg-violet-50 text-violet-600 ring-violet-200", glow: "bg-violet-400" },
  red: { tile: "bg-red-50 text-red-600 ring-red-200", glow: "bg-red-400" },
  slate: { tile: "bg-slate-100 text-slate-700 ring-slate-300", glow: "bg-slate-400" },
  teal: { tile: "bg-teal-50 text-teal-600 ring-teal-200", glow: "bg-teal-400" },
  cyan: { tile: "bg-cyan-50 text-cyan-600 ring-cyan-200", glow: "bg-cyan-400" },
  amber: { tile: "bg-amber-50 text-amber-600 ring-amber-200", glow: "bg-amber-400" },
  orange: { tile: "bg-orange-50 text-orange-600 ring-orange-200", glow: "bg-orange-400" },
  emerald: { tile: "bg-emerald-50 text-emerald-600 ring-emerald-200", glow: "bg-emerald-400" },
  rose: { tile: "bg-rose-50 text-rose-600 ring-rose-200", glow: "bg-rose-400" },
};

export default function CategoryCard({ c, count }: { c: Cat; count: number }) {
  const col = COLORS[c.color];
  const Icon = LUCIDE[c.icon];
  return (
    <Link href={`/browse?category=${c.slug}`}
      className="group relative overflow-hidden rounded-2xl border border-black/10 bg-white p-4 transition sm:p-5 hover:-translate-y-0.5 hover:border-black/20 hover:shadow-lg">
      <span aria-hidden className={`pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full opacity-[0.12] blur-2xl transition group-hover:opacity-25 ${col.glow}`} />
      <ChevronRight aria-hidden className="absolute right-3 top-4 h-5 w-5 sm:right-4 sm:top-5 text-black/25 transition group-hover:translate-x-0.5 group-hover:text-black/50" />
      <span className={`relative flex h-12 w-12 items-center justify-center rounded-xl ring-1 ${col.tile}`}>
        {Icon ? <Icon className="h-6 w-6" strokeWidth={1.75} /> : <TruckIcon kind={c.icon} />}
      </span>
      <p className="relative mt-4 text-base font-semibold leading-tight sm:mt-5 sm:text-lg">{c.name}</p>
      <p className="relative mt-1 text-xs text-black/55 sm:text-sm">{c.hint}</p>
      {count > 0 && <p className="relative mt-3 text-xs font-semibold text-brand">{count} listed</p>}
    </Link>
  );
}
