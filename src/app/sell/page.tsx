import { requireUser } from "@/lib/auth";
import ListingForm from "@/components/ListingForm";
import { usingSupabaseStorage } from "@/lib/storage";
import { LISTING_PLANS, money } from "@/lib/pricing";

export const metadata = { title: "Sell your tow truck" };

export default async function Sell() {
  await requireUser("/sell");
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="display text-4xl font-bold">Sell your truck or equipment</h1>
      <p className="mb-6 text-black/60">Fill in the spec sheet, then pick how long it runs. Listings start at {money(LISTING_PLANS["30d"].cents)}.</p>
      <ListingForm directUpload={usingSupabaseStorage()} />
    </div>
  );
}
