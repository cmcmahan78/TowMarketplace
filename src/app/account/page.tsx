import Link from "next/link";
import { BadgeCheck, ChevronRight, CircleDollarSign, HelpCircle, LayoutList, LogOut, MessageSquare, Plus, Shield } from "lucide-react";
import { requireUser, isAdmin, isDealer } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import ProfileForm from "@/components/ProfileForm";

export const metadata = { title: "Account" };

// Phone-friendly account hub (the "Account" tab).
export default async function Account({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const user = await requireUser("/account");
  const { reset } = await searchParams;
  const rows: [string, string, typeof Plus][] = [
    ["/sell", "Sell a truck or equipment", Plus],
    ["/dashboard", "My listings", LayoutList],
    ["/messages", "Messages", MessageSquare],
    ["/dealers", isDealer(user) ? "Dealer membership" : "Become a dealer", BadgeCheck],
    ["/pricing", "Pricing", CircleDollarSign],
    ["/#how", "How it works", HelpCircle],
    ...(isAdmin(user.email) ? [["/admin", "Admin", Shield] as [string, string, typeof Plus]] : []),
  ];
  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      {reset && <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-900">Your password was changed. Any other devices have been signed out.</p>}
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-xl font-bold text-white">
          {(user.companyName || user.name).slice(0, 1).toUpperCase()}
        </span>
        <div>
          <p className="text-lg font-semibold">{user.companyName || user.name}</p>
          <p className="text-sm text-black/55">{user.email}</p>
        </div>
      </div>
      <nav className="card mt-6 divide-y divide-black/5 overflow-hidden">
        {rows.map(([href, label, Icon]) => (
          <Link key={href} href={href} className="flex min-h-14 items-center gap-3 px-4 active:bg-black/5">
            <Icon className="h-5 w-5 text-brand" aria-hidden />
            <span className="flex-1 font-medium">{label}</span>
            <ChevronRight className="h-5 w-5 text-black/30" aria-hidden />
          </Link>
        ))}
      </nav>
      <ProfileForm name={user.name} companyName={user.companyName} phone={user.phone} emailNotifications={user.emailNotifications} />
      <form action={logout} className="mt-4">
        <button className="btn-ghost w-full"><LogOut className="h-4 w-4" aria-hidden />Log out</button>
      </form>
    </div>
  );
}
