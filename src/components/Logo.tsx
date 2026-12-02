export default function Logo({ className = "", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span className={`display flex items-center gap-2 text-2xl font-extrabold tracking-tight ${className}`}>
      <svg viewBox="0 0 48 32" className="h-7 w-10" aria-hidden>
        <rect x="1" y="12" width="22" height="12" rx="2" fill="#1d5bd8" />
        <path d="M23 8h9l6 8v8H23z" fill="#1d5bd8" />
        <path d="M26 11h5l3.5 5H26z" fill="#0b1f44" />
        <path d="M1 12 L14 3" stroke="#1d5bd8" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M14 3 v6" stroke="#1d5bd8" strokeWidth="2" />
        <circle cx="9" cy="26" r="4" fill="#fff" stroke="#0b1f44" strokeWidth="2" />
        <circle cx="31" cy="26" r="4" fill="#fff" stroke="#0b1f44" strokeWidth="2" />
      </svg>
      <span>TOWTRUCK<span className={onDark ? "text-brand-sky" : "text-brand"}>MARKET</span></span>
    </span>
  );
}
