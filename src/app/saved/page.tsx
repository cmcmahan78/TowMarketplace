import Link from "next/link";
import { Heart } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import ListingCard from "@/components/ListingCard";
import { trendingIds } from "@/lib/trending";

export const metadata = { title: "Saved" };
export const dynamic = "force-dynamic";

export default async function Saved() {
  const user = await requireUser("/saved");
  const rows = await db.savedListing.findMany({
    where: { userId: user.id },
    include: { listing: true },
    orderBy: { createdAt: "desc" },
  });
  const now = new Date();
  const trending = await trendingIds();
  const live = rows.filter((r) => r.listing.status === "ACTIVE" && r.listing.expiresAt && r.listing.expiresAt > now);
  const gone = rows.length - live.length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="display text-4xl font-bold">Saved</h1>
      <p className="text-sm text-black/60">{live.length} saved listing{live.length === 1 ? "" : "s"}</p>
      {live.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center gap-3 p-10 text-center">
          <Heart className="h-8 w-8 text-black/30" aria-hidden />
          <p className="font-semibold">Nothing saved yet</p>
          <p className="max-w-sm text-sm text-black/60">Tap the heart on any listing to keep it here while you compare trucks.</p>
          <Link href="/browse" className="btn-primary mt-2">Browse listings</Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {live.map((r) => <ListingCard key={r.listingId} l={r.listing} saved back="/saved" trending={trending.has(r.listingId)} />)}
        </div>
      )}
      {gone > 0 && <p className="mt-6 text-sm text-black/50">{gone} saved listing{gone === 1 ? " has" : "s have"} sold or expired and {gone === 1 ? "is" : "are"} hidden.</p>}
    </div>
  );
}
