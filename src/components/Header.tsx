import Link from "next/link";
import Logo from "./Logo";
import { currentUser, isAdmin } from "@/lib/auth";
import { logout } from "@/app/actions/auth";

export default async function Header() {
  const user = await currentUser();
  return (
    <header className="sticky top-0 z-30 bg-ink text-white">
      <div className="hazard h-1.5" />
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Link href="/" aria-label="TowTruckMarket home"><Logo /></Link>
        <nav className="ml-auto hidden items-center gap-5 text-sm font-medium text-white/80 md:flex">
          <Link href="/browse" className="hover:text-white">Browse</Link>
          <Link href="/#how" className="hover:text-white">How it works</Link>
          <Link href="/pricing" className="hover:text-white">Pricing</Link>
          <Link href="/dealers" className="hover:text-white">Dealers</Link>
          {user ? (
            <>
              <Link href="/messages" className="hover:text-white">Messages</Link>
              <Link href="/dashboard" className="hover:text-white">My listings</Link>
              {isAdmin(user.email) && <Link href="/admin" className="hover:text-white">Admin</Link>}
              <form action={logout}><button className="hover:text-white">Log out</button></form>
            </>
          ) : (
            <Link href="/login" className="hover:text-white">Log in</Link>
          )}
        </nav>
        <Link href="/sell" className="btn-primary ml-auto md:ml-0">Sell a truck</Link>
      </div>
      <nav className="flex gap-5 overflow-x-auto border-t border-white/10 px-4 py-2 text-sm text-white/80 md:hidden">
        <Link href="/browse">Browse</Link>
        <Link href="/pricing">Pricing</Link>
        <Link href="/dealers">Dealers</Link>
        {user ? (
          <>
            <Link href="/messages">Messages</Link>
            <Link href="/dashboard">My listings</Link>
          </>
        ) : (
          <Link href="/login">Log in</Link>
        )}
      </nav>
    </header>
  );
}
