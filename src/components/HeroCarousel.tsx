"use client";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

const SLIDES = [
  { src: "/hero/heavy-wrecker.webp", alt: "White heavy-duty integrated wrecker with a red boom", caption: "Heavy-duty wreckers", href: "/browse?category=wrecker-heavy", pos: "60% 55%" },
  { src: "/hero/light-wrecker.jpg", alt: "Red Ram 4500 light-duty wrecker", caption: "Light-duty wreckers", href: "/browse?category=wrecker-light", pos: "70% 60%" },
  { src: "/hero/self-loader.jpg", alt: "Black Ram 5500 with a blue Jerr-Dan wheel-lift", caption: "Self-loaders & wheel-lifts", href: "/browse?category=wrecker-light", pos: "55% 50%" },
];

export default function HeroCarousel() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 6000);
    return () => clearInterval(t);
  }, [paused]);

  const go = (d: number) => setI((n) => (n + d + SLIDES.length) % SLIDES.length);

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden sm:aspect-[16/8] md:absolute md:inset-0 md:aspect-auto" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel" aria-label="Featured tow trucks">
      {SLIDES.map((s, n) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={s.src} src={s.src} alt={s.alt} aria-hidden={n !== i}
          loading={n === 0 ? "eager" : "lazy"} fetchPriority={n === 0 ? "high" : "auto"}
          style={{ objectPosition: s.pos }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${n === i ? "opacity-100" : "opacity-0"}`} />
      ))}
      {/* Readability: dark on the left behind the text, darker at the bottom on phones */}
      <div className="absolute inset-0 bg-gradient-to-t from-navy/70 via-transparent to-transparent md:bg-gradient-to-r md:from-navy/95 md:via-navy/65 md:to-transparent" />

      <div className="absolute bottom-3 right-3 z-10 md:bottom-5 md:right-4 flex items-center gap-3">
        <a href={SLIDES[i].href} className="hidden items-center gap-1 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-black/75 sm:inline-flex">
          {SLIDES[i].caption}<ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </a>
        <button onClick={() => go(-1)} aria-label="Previous photo" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75"><ChevronLeft className="h-5 w-5" aria-hidden /></button>
        <div className="flex gap-1.5">
          {SLIDES.map((s, n) => (
            <button key={s.src} onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`} aria-current={n === i}
              className={`h-2 rounded-full transition-all ${n === i ? "w-6 bg-white" : "w-2 bg-white/60 hover:bg-white"}`} />
          ))}
        </div>
        <button onClick={() => go(1)} aria-label="Next photo" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75"><ChevronRight className="h-5 w-5" aria-hidden /></button>
      </div>
    </div>
  );
}
