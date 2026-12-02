"use client";
import { startTransition, useActionState, useState } from "react";
import type { Listing } from "@prisma/client";
import { saveListing } from "@/app/actions/listings";
import { BODY_MAKES, CATEGORIES, TRUCK_MAKES, US_STATES } from "@/lib/catalog";
import { Camera, X } from "lucide-react";

type L = Partial<Listing> & { photoList?: string[] };


const val = (d: L | undefined, k: keyof Listing) => {
  const x = d?.[k];
  if (typeof x === "boolean") return x ? "yes" : "no";
  return (x ?? "") as string | number;
};

function F({ d, name, label, ...rest }: { d?: L; name: keyof Listing; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <div><label className="label" htmlFor={name}>{label}</label><input id={name} name={name} defaultValue={val(d, name)} className="input" {...rest} /></div>;
}

function S({ d, name, label, options, placeholder = "Select…" }: { d?: L; name: keyof Listing; label: string; options: (string | [string, string])[]; placeholder?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <select id={name} name={name} defaultValue={String(val(d, name))} className="input">
        <option value="">{placeholder}</option>
        {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
      </select>
    </div>
  );
}

// Shrink big phone photos before upload: faster on cell data, smaller pages for buyers.
const MAX_SIDE = 2000;
async function shrink(file: File): Promise<File> {
  try {
    if (file.size < 1_500_000) return file;
    const img = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file; // the server still checks every photo
  }
}

export default function ListingForm({ listing, directUpload = false }: { listing?: L; directUpload?: boolean }) {
  const [state, action, pending] = useActionState(saveListing, undefined);
  const [keep, setKeep] = useState<string[]>(listing?.photoList ?? []);
  const [previews, setPreviews] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUploadError(null);
    const fd = new FormData(e.currentTarget);
    fd.delete("photos");
    try {
      if (files.length) {
        setProgress("Preparing photos…");
        const ready = await Promise.all(files.slice(0, 20).map(shrink));
        if (directUpload) {
          const res = await fetch("/api/uploads/sign", {
            method: "POST", headers: { "content-type": "application/json" },
            body: JSON.stringify({ types: ready.map((f) => f.type) }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Couldn't start the upload.");
          let done = 0;
          await Promise.all(ready.map(async (f, i) => {
            const put = await fetch(data.uploads[i].uploadUrl, { method: "PUT", headers: { "content-type": f.type }, body: f });
            if (!put.ok) throw new Error("A photo didn't upload. Check your connection and try again.");
            setProgress(`Uploading photos ${++done} of ${ready.length}…`);
          }));
          data.uploads.forEach((u: { publicUrl: string }) => fd.append("uploadedPhotos", u.publicUrl));
        } else {
          ready.forEach((f) => fd.append("photos", f));
        }
      }
      setProgress(null);
      startTransition(() => action(fd));
    } catch (err) {
      setProgress(null);
      setUploadError((err as Error).message);
    }
  }

  const busy = pending || !!progress;

  return (
    <form action={action} onSubmit={submit} className="space-y-6">
      {listing?.id && <input type="hidden" name="id" value={listing.id} />}

      <section className="card space-y-4 p-5">
        <h2 className="display text-2xl font-bold">1. The basics</h2>
        <S d={listing} name="category" label="Category *" options={CATEGORIES.map((c) => [c.slug, c.name])} />
        <F d={listing} name="title" label="Listing title *" placeholder="2019 Ford F-550 with 21' Jerr-Dan rollback" required maxLength={100} />
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="label" htmlFor="price">Price (USD) *</label>
            <input id="price" name="price" inputMode="numeric" required className="input" placeholder="68,500"
              defaultValue={listing?.priceCents ? String(listing.priceCents / 100) : ""} /></div>
          <S d={listing} name="condition" label="Condition" options={[["USED", "Used"], ["NEW", "New"], ["FOR_PARTS", "For parts / project"]]} placeholder="Used" />
          <label className="flex items-end gap-2 pb-3 text-sm"><input type="checkbox" name="openToTrades" defaultChecked={!!listing?.openToTrades} /> Open to trades</label>
        </div>
        <div><label className="label" htmlFor="description">Description *</label>
          <textarea id="description" name="description" rows={7} required className="input" defaultValue={listing?.description ?? ""}
            placeholder="Service history, recent work, what's included (dollies, chains, light bar, toolboxes), any issues…" /></div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="display text-2xl font-bold">2. Truck / chassis</h2>
        <p className="-mt-2 text-sm text-black/55">Skip what doesn&apos;t apply (e.g. for equipment or parts).</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <F d={listing} name="year" label="Year" inputMode="numeric" placeholder="2019" />
          <S d={listing} name="make" label="Make" options={TRUCK_MAKES} />
          <F d={listing} name="model" label="Model" placeholder="F-550 XL" />
          <F d={listing} name="mileage" label="Mileage" inputMode="numeric" placeholder="84,000" />
          <F d={listing} name="engine" label="Engine" placeholder="6.7L Power Stroke" />
          <S d={listing} name="transmission" label="Transmission" options={["Automatic", "Manual"]} />
          <S d={listing} name="drivetrain" label="Drivetrain" options={["2WD", "4WD", "6x4", "6x6", "8x4", "Other"]} />
          <S d={listing} name="fuel" label="Fuel" options={["Diesel", "Gas", "Electric", "Other"]} />
          <F d={listing} name="gvwr" label="GVWR (lb)" inputMode="numeric" placeholder="19,500" />
          <S d={listing} name="cdlRequired" label="CDL required?" options={[["no", "No (non-CDL)"], ["yes", "Yes"]]} placeholder="Not sure"
          />
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="display text-2xl font-bold">3. Tow equipment</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <S d={listing} name="bodyMake" label="Body / bed make" options={BODY_MAKES} />
          <F d={listing} name="bedLengthFt" label="Bed length (ft)" inputMode="decimal" placeholder="21" />
          <F d={listing} name="towCapacityLbs" label="Bed / boom capacity (lb)" inputMode="numeric" placeholder="10,000" />
          <F d={listing} name="wheelLiftLbs" label="Wheel-lift rating (lb)" inputMode="numeric" placeholder="3,500" />
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="display text-2xl font-bold">4. Location</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <F d={listing} name="city" label="City *" required />
          <S d={listing} name="state" label="State *" options={US_STATES} />
          <F d={listing} name="zip" label="ZIP" inputMode="numeric" />
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="display text-2xl font-bold">5. Photos</h2>
        <p className="-mt-2 text-sm text-black/55">Up to 20 photos. Large photos are shrunk automatically. The first photo is the cover. Include the bed, wheel-lift, controls and odometer.</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {keep.map((p) => (
            <div key={p} className="relative aspect-square overflow-hidden rounded-md bg-black/5">
              <input type="hidden" name="keepPhotos" value={p} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="h-full w-full object-cover" />
              <button type="button" onClick={() => setKeep(keep.filter((x) => x !== p))}
                aria-label="Remove photo" className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white"><X className="h-4 w-4" aria-hidden /></button>
            </div>
          ))}
          {previews.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p} src={p} alt="" className="aspect-square rounded-md object-cover opacity-80" />
          ))}
        </div>
        <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand/40 bg-blue-50/50 p-4 text-center active:bg-blue-50">
          <Camera className="h-7 w-7 text-brand" aria-hidden />
          <span className="font-semibold text-brand">{previews.length ? `${previews.length} photo${previews.length > 1 ? "s" : ""} selected. Tap to change.` : "Add photos"}</span>
          <span className="text-xs text-black/55">Take new ones or choose from your gallery</span>
          <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple className="sr-only"
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              setFiles(picked);
              setPreviews(picked.map((f) => URL.createObjectURL(f)));
            }} />
        </label>
      </section>

      {state?.error && <p className="rounded-lg bg-red-100 p-3 text-sm font-medium text-red-800">{state.error}</p>}
      {uploadError && <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm font-medium text-red-800">{uploadError}</p>}
      <button disabled={busy} className="btn-primary w-full py-3.5 text-base">
        {progress ?? (pending ? "Saving…" : listing?.id ? "Save changes" : "Continue to publish")}
      </button>
    </form>
  );
}
