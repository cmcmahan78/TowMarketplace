export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`display flex items-center gap-2 text-2xl font-extrabold tracking-tight ${className}`}>
      <svg viewBox="0 0 48 32" className="h-7 w-10" aria-hidden>
        <rect x="1" y="12" width="22" height="12" rx="2" fill="#f5a400" />
        <path d="M23 8h9l6 8v8H23z" fill="#f5a400" />
        <path d="M26 11h5l3.5 5H26z" fill="#16181d" />
        <path d="M1 12 L14 3" stroke="#f5a400" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M14 3 v6" stroke="#f5a400" strokeWidth="2" />
        <circle cx="9" cy="26" r="4" fill="#fff" stroke="#16181d" strokeWidth="2" />
        <circle cx="31" cy="26" r="4" fill="#fff" stroke="#16181d" strokeWidth="2" />
      </svg>
      <span>TOWTRUCK<span className="text-amber-brand">MARKET</span></span>
    </span>
  );
}
