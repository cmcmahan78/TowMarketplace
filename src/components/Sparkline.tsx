// Tiny 14-day trend line for listing views. Server-rendered SVG, no chart library needed.
export default function Sparkline({ values, label }: { values: number[]; label: string }) {
  const w = 84, h = 28, pad = 2;
  const max = Math.max(1, ...values);
  const x = (i: number) => pad + (i * (w - pad * 2)) / Math.max(1, values.length - 1);
  const y = (v: number) => h - pad - (v / max) * (h - pad * 2);
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(values.length - 1).toFixed(1)},${h - pad} L${x(0).toFixed(1)},${h - pad} Z`;
  const last = values.length - 1;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={label} className="flex-none">
      <title>{label}</title>
      <path d={area} fill="#1d5bd8" opacity="0.1" />
      <path d={line} fill="none" stroke="#1d5bd8" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last)} cy={y(values[last] ?? 0)} r="2.5" fill="#1d5bd8" />
    </svg>
  );
}
