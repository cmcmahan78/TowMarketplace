export default function Legal({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="display text-4xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-black/50">Last updated: December 2, 2026</p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-black/80 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-navy">{children}</div>
    </div>
  );
}
