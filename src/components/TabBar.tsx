"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, MessageSquare, Plus, Search, UserRound } from "lucide-react";

// App-style bottom navigation for phones. Hidden on detail pages that have
// their own bottom action bar (a listing, a message thread, checkout).
export default function TabBar({ loggedIn, unread }: { loggedIn: boolean; unread: number }) {
  const path = usePathname() || "/";
  if (/^\/(listing\/|messages\/|checkout|sell\/)/.test(path)) return null;
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const Item = ({ href, label, Icon, badge }: { href: string; label: string; Icon: typeof House; badge?: number }) => (
    <Link href={href} aria-current={active(href) ? "page" : undefined}
      className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 pt-1 text-[11px] font-medium ${active(href) ? "text-brand" : "text-navy/55"}`}>
      <Icon className="h-6 w-6" strokeWidth={active(href) ? 2.3 : 1.8} aria-hidden />
      {label}
      {!!badge && <span className="absolute right-[calc(50%-18px)] top-0.5 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-4 text-white">{badge > 9 ? "9+" : badge}</span>}
    </Link>
  );
  return (
    <>
      <div className="h-[calc(4rem+env(safe-area-inset-bottom))] md:hidden" aria-hidden />
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="flex h-16 items-stretch">
          <Item href="/" label="Home" Icon={House} />
          <Item href="/browse" label="Browse" Icon={Search} />
          <Link href="/sell" className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-brand">
            <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-brand/30 ring-4 ring-white">
              <Plus className="h-6 w-6" strokeWidth={2.5} aria-hidden />
            </span>
            Sell
          </Link>
          <Item href="/messages" label="Messages" Icon={MessageSquare} badge={unread} />
          <Item href={loggedIn ? "/account" : "/login"} label={loggedIn ? "Account" : "Log in"} Icon={UserRound} />
        </div>
      </nav>
    </>
  );
}
