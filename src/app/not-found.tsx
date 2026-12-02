import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="display text-7xl font-extrabold text-amber-brand">404</p>
      <h1 className="display text-3xl font-bold">This one got towed.</h1>
      <p className="mt-2 text-black/60">The page or listing you&apos;re looking for isn&apos;t here anymore.</p>
      <Link href="/browse" className="btn-primary mt-6">Browse listings</Link>
    </div>
  );
}
