"use client";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";

// Swipeable photo gallery: native scroll-snap on phones, arrows + thumbnails on desktop.
export default function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const [i, setI] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const k = (n + photos.length) % photos.length;
    el.scrollTo({ left: k * el.clientWidth, behavior: "smooth" });
  };
  if (!photos.length)
    return (
      <div className="-mx-4 flex aspect-[4/3] items-center justify-center bg-navy-soft text-white/50 sm:mx-0 sm:rounded-xl">
        <ImageOff className="h-8 w-8" aria-hidden />
      </div>
    );
  return (
    <div>
      <div className="relative -mx-4 sm:mx-0">
        <div ref={track} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto bg-navy [scrollbar-width:none] sm:rounded-xl [&::-webkit-scrollbar]:hidden">
          {photos.map((p, n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p} src={p} alt={`${title}, photo ${n + 1} of ${photos.length}`} loading={n === 0 ? "eager" : "lazy"}
              className="h-full w-full flex-none snap-center object-contain" />
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <button aria-label="Previous photo" onClick={() => go(i - 1)}
              className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75 sm:flex">
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <button aria-label="Next photo" onClick={() => go(i + 1)}
              className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75 sm:flex">
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">{i + 1} / {photos.length}</span>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 sm:hidden" aria-hidden>
              {photos.slice(0, 10).map((p, n) => <span key={p} className={`h-1.5 rounded-full transition-all ${n === i ? "w-4 bg-white" : "w-1.5 bg-white/50"}`} />)}
            </div>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="mt-2 hidden gap-2 overflow-x-auto sm:flex">
          {photos.map((p, n) => (
            <button key={p} onClick={() => go(n)} aria-label={`Show photo ${n + 1}`}
              className={`h-16 w-20 flex-none overflow-hidden rounded-md border-2 ${n === i ? "border-brand" : "border-transparent"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
