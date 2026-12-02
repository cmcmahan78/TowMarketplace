import Link from "next/link";
import Logo from "./Logo";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";

// Phones: white bar with the logo (navigation lives in the bottom tab bar).
// Computers: navy bar with logo, centered site links, account links and a "List your truck" button.
export default async function Header() {
  const user = await currentUser();
  const unread = user
    ? await db.message.count({
        where: { readAt: null, senderId: { not: user.id }, thread: { OR: [{ buyerId: user.id }, { sellerId: user.id }] } },
      })
    : 0;
  const acct = (href: string) => (user ? href : `/login?next=${encodeURIComponent(href)}`);

  return (
    <header className="sticky top-0 z-30">
      {/* Phone header (unchanged) */}
      <div className="border-b border-black/10 bg-white/95 text-navy backdrop-blur md:hidden">
        <div className="accent-bar h-1" />
        <div className="flex items-center gap-4 px-4 py-2.5">
          <Link href="/" aria-label="TowTruckMarket home"><Logo /></Link>
          {!user && <Link href="/login" className="ml-auto text-sm font-semibold text-brand">Log in</Link>}
        </div>
      </div>

      {/* Computer header */}
      <div className="hidden border-b border-white/10 bg-navy text-white md:block">
        <div className="mx-auto grid max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-6 px-4 py-3">
          <Link href="/" aria-label="TowTruckMarket home"><Logo onDark /></Link>
          <nav aria-label="Site" className="flex items-center justify-center gap-6 whitespace-nowrap text-[15px] font-medium text-white/80 lg:gap-9">
            <Link href="/browse" className="transition hover:text-white">Browse</Link>
            <Link href="/#how" className="hidden transition hover:text-white lg:inline">How it works</Link>
            <Link href="/sell" className="transition hover:text-white">Sell a truck</Link>
            <Link href="/dealers" className="transition hover:text-white">Dealers</Link>
          </nav>
          <div className="flex items-center gap-5 whitespace-nowrap text-[15px] font-medium text-white/80">
            <Link href={acct("/messages")} className="relative transition hover:text-white">
              Messages
              {unread > 0 && (
                <span className="absolute -right-3 -top-1.5 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-4 text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            <Link href={acct("/saved")} className="hidden transition hover:text-white lg:inline">Saved</Link>
            <Link href={user ? "/account" : "/login"} className="transition hover:text-white">{user ? "Account" : "Log in"}</Link>
            <Link href="/sell" className="btn-primary ml-1 px-5">List your truck</Link>
          </div>
        </div>
      </div>
    </header>
  );
}
