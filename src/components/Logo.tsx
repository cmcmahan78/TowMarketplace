// "Fleet Badge" logo: a shield with a rollback truck, plus a stacked wordmark.
// Colors: on light backgrounds the shield is navy; on dark backgrounds it is brand blue.

export function ShieldMark({ onDark = false, withText = true, className = "" }: { onDark?: boolean; withText?: boolean; className?: string }) {
  const tile = onDark ? "#1d5bd8" : "#0b1f44";
  const ring = onDark ? "#0b1f44" : "#8ab8ff";
  const ink = "#ffffff";
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M32 3L57 10V30C57 46 46 56 32 61C18 56 7 46 7 30V10Z" fill={tile} />
      <path d="M32 7.5L53 13.4V30C53 43.5 44 52 32 56.5C20 52 11 43.5 11 30V13.4Z" fill="none" stroke={ring} strokeWidth="1.4" />
      <g transform={withText ? undefined : "translate(0 4)"}>
        <path d="M14 30L36 25.5V29L14.5 33Z" fill={ink} />
        <path d="M37 21H45L50 27.5V34H37Z" fill={ink} />
        <path d="M39.2 23.2H44L47.4 27.6H39.2Z" fill={tile} />
        <rect x="13" y="33" width="37" height="2.6" fill={ink} />
        <circle cx="20" cy="37.5" r="3.4" fill={ink} stroke={tile} strokeWidth="1.6" />
        <circle cx="44" cy="37.5" r="3.4" fill={ink} stroke={tile} strokeWidth="1.6" />
      </g>
      {withText && (
        <text x="32" y="52" textAnchor="middle" fontFamily="'Barlow Condensed', sans-serif" fontWeight="800" fontSize="10.5" letterSpacing="1" fill={ink}>TTM</text>
      )}
    </svg>
  );
}

export default function Logo({ className = "", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span className={`display flex items-center gap-2.5 ${className}`}>
      <ShieldMark onDark={onDark} className="h-11 w-11 flex-none" />
      <span className={`text-[22px] font-extrabold leading-[0.88] tracking-wide ${onDark ? "text-white" : "text-navy"}`}>
        TOWTRUCK<br /><span className={onDark ? "text-brand-sky" : "text-brand"}>MARKET</span>
      </span>
    </span>
  );
}
