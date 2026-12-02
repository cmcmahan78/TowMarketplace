import { Heart } from "lucide-react";
import { toggleSave } from "@/app/actions/saved";

// Heart toggle. Works without JavaScript: it's a form that posts to a server action.
export default function SaveButton({ listingId, saved, back, variant = "overlay" }: {
  listingId: string; saved: boolean; back: string; variant?: "overlay" | "button";
}) {
  const label = saved ? "Remove from saved" : "Save listing";
  return (
    <form action={toggleSave}>
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="back" value={back} />
      {variant === "overlay" ? (
        <button aria-label={label} title={label} aria-pressed={saved}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-navy shadow-md ring-1 ring-black/5 transition hover:scale-105 active:scale-95">
          <Heart className={`h-5 w-5 ${saved ? "fill-red-600 text-red-600" : ""}`} strokeWidth={2.2} aria-hidden />
        </button>
      ) : (
        <button aria-pressed={saved} className="btn-ghost">
          <Heart className={`h-4 w-4 ${saved ? "fill-red-600 text-red-600" : ""}`} strokeWidth={2.2} aria-hidden />
          {saved ? "Saved" : "Save"}
        </button>
      )}
    </form>
  );
}
