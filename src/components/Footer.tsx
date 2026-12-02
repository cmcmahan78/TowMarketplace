import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="mt-16 bg-navy text-white/70">
      <div className="accent-bar h-1.5" />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center">
        <div>
          <Logo className="text-white" onDark />
          <p className="mt-2 text-sm">The marketplace for tow trucks and towing equipment.</p>
        </div>
        <nav className="flex flex-wrap gap-5 text-sm md:ml-auto">
          <Link href="/browse" className="hover:text-white">Browse</Link>
          <Link href="/pricing" className="hover:text-white">Pricing</Link>
          <Link href="/dealers" className="hover:text-white">Dealers</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/refund-policy" className="hover:text-white">Refunds</Link>
        </nav>
      </div>
      <p className="pb-8 text-center text-xs text-white/40">© {new Date().getFullYear()} TowTruckMarket. All rights reserved.</p>
    </footer>
  );
}
