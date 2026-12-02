import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { photosOf } from "@/lib/listings";
import ListingForm from "@/components/ListingForm";
import { usingSupabaseStorage } from "@/lib/storage";

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/sell/${id}/edit`);
  const l = await db.listing.findUnique({ where: { id } });
  if (!l || l.sellerId !== user.id) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="display mb-6 text-4xl font-bold">Edit listing</h1>
      <ListingForm listing={{ ...l, photoList: photosOf(l) }} directUpload={usingSupabaseStorage()} />
    </div>
  );
}
