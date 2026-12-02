"use client";
import { useState } from "react";

export default function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const [i, setI] = useState(0);
  if (!photos.length) return <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-steel text-white/40">No photos</div>;
  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-ink">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photos[i]} alt={`${title}, photo ${i + 1}`} className="h-full w-full object-contain" />
        {photos.length > 1 && (
          <>
            <button aria-label="Previous photo" onClick={() => setI((i - 1 + photos.length) % photos.length)}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-3 py-2 text-white">‹</button>
            <button aria-label="Next photo" onClick={() => setI((i + 1) % photos.length)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-3 py-2 text-white">›</button>
            <span className="absolute bottom-2 right-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">{i + 1} / {photos.length}</span>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {photos.map((p, n) => (
            <button key={p} onClick={() => setI(n)} className={`h-16 w-20 flex-none overflow-hidden rounded-md border-2 ${n === i ? "border-amber-brand" : "border-transparent"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
