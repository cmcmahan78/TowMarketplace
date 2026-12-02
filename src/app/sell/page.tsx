import { requireUser } from "@/lib/auth";
import ListingForm from "@/components/ListingForm";

export const metadata = { title: "Sell your tow truck" };

export default async function Sell() {
  await requireUser("/sell");
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="display text-4xl font-bold">Sell your truck or equipment</h1>
      <p className="mb-6 text-black/60">Fill in the spec sheet, then pick how long it runs. Listings start at $19.</p>
      <ListingForm />
    </div>
  );
}
