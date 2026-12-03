"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, isAdmin } from "@/lib/auth";
import { savePhotos, verifyUploads } from "@/lib/storage";
import { allow } from "@/lib/ratelimit";
import { CATEGORIES, US_STATES } from "@/lib/catalog";
import type { FormState } from "./auth";

const optNum = z.preprocess(
  (v) => (v === "" || v == null ? undefined : Number(String(v).replace(/[,$\s]/g, ""))),
  z.number().nonnegative().optional(),
);
const optStr = z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim() : undefined), z.string().max(120).optional());

const ListingSchema = z.object({
  category: z.enum(CATEGORIES.map((c) => c.slug) as [string, ...string[]], { message: "Pick a category" }),
  title: z.string().trim().min(5, "Title is too short").max(100),
  description: z.string().trim().min(20, "Add a longer description (20+ characters)").max(8000),
  price: z.preprocess((v) => Number(String(v).replace(/[,$\s]/g, "")), z.number({ message: "Enter a price" }).positive("Enter a price").max(5_000_000)),
  openToTrades: z.preprocess((v) => v === "on", z.boolean()),
  year: optNum, make: optStr, model: optStr, mileage: optNum, engine: optStr, transmission: optStr,
  drivetrain: optStr, fuel: optStr, gvwr: optNum,
  cdlRequired: z.preprocess((v) => (v === "yes" ? true : v === "no" ? false : undefined), z.boolean().optional()),
  bodyMake: optStr, bedLengthFt: optNum, towCapacityLbs: optNum, wheelLiftLbs: optNum,
  condition: z.preprocess((v) => v || undefined, z.enum(["NEW", "USED", "FOR_PARTS"]).default("USED")),
  city: z.string().trim().min(2, "Enter a city").max(80),
  state: z.enum(US_STATES as [string, ...string[]], { message: "Pick a state" }),
  zip: optStr,
});

function toData(d: z.infer<typeof ListingSchema>) {
  const { price, ...rest } = d;
  return {
    ...rest,
    priceCents: Math.round(price * 100),
    year: d.year != null ? Math.round(d.year) : undefined,
    mileage: d.mileage != null ? Math.round(d.mileage) : undefined,
    gvwr: d.gvwr != null ? Math.round(d.gvwr) : undefined,
    towCapacityLbs: d.towCapacityLbs != null ? Math.round(d.towCapacityLbs) : undefined,
    wheelLiftLbs: d.wheelLiftLbs != null ? Math.round(d.wheelLiftLbs) : undefined,
  };
}

export async function saveListing(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/sell");
  const parsed = ListingSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const id = String(fd.get("id") || "");
  const existing = id ? await db.listing.findUnique({ where: { id } }) : null;
  if (!existing && !(await allow([{ key: `newlisting:user:${user.id}`, max: 20, windowMinutes: 1440 }])))
    return { error: "You've created a lot of listings today. Please try again tomorrow, or contact us if you're a dealer." };
  if (id && (!existing || existing.sellerId !== user.id)) return { error: "Listing not found" };

  let newPhotos: string[] = [];
  try {
    // Live site: photos were uploaded straight to Supabase; check them. Local: files arrive here.
    const uploaded = fd.getAll("uploadedPhotos").map(String).filter(Boolean);
    newPhotos = uploaded.length
      ? await verifyUploads(user.id, uploaded)
      : await savePhotos(fd.getAll("photos").filter((f): f is File => f instanceof File));
  } catch (e) {
    return { error: (e as Error).message };
  }
  // Only keep photos that already belong to this listing (the list comes from the browser).
  const current = existing ? (JSON.parse(existing.photos) as string[]) : [];
  const keep = fd.getAll("keepPhotos").map(String).filter((u) => current.includes(u));
  const photos = JSON.stringify([...keep, ...newPhotos].slice(0, 20));
  if (!existing && newPhotos.length === 0) return { error: "Add at least one photo" };

  const data = { ...toData(parsed.data), photos };
  if (existing) {
    await db.listing.update({ where: { id: existing.id }, data });
    revalidatePath(`/listing/${existing.id}`);
    redirect(existing.status === "DRAFT" ? `/sell/${existing.id}/publish` : `/dashboard?saved=1`);
  }
  const created = await db.listing.create({ data: { ...data, sellerId: user.id } });
  redirect(`/sell/${created.id}/publish`);
}

/** Seller: mark sold / available again. Admin: remove / restore. */
export async function setListingStatus(fd: FormData) {
  const user = await requireUser();
  const id = String(fd.get("id"));
  const status = String(fd.get("status"));
  const l = await db.listing.findUnique({ where: { id } });
  if (!l) return;
  const admin = isAdmin(user.email);
  const owner = l.sellerId === user.id;
  const ok =
    (admin && ["SOLD", "REMOVED", "ACTIVE"].includes(status)) ||
    (owner && status === "SOLD" && l.status === "ACTIVE") ||
    (owner && status === "ACTIVE" && l.status === "SOLD"); // undo "sold"
  if (!ok) return;
  await db.listing.update({ where: { id }, data: { status } });
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  revalidatePath(`/listing/${id}`);
}

/** Seller deletes a listing. Drafts are removed completely; published listings are hidden
 *  everywhere but kept so buyers' existing conversations and payment records still make sense. */
export async function deleteListing(fd: FormData) {
  const user = await requireUser();
  const id = String(fd.get("id"));
  const l = await db.listing.findUnique({ where: { id } });
  if (!l || l.sellerId !== user.id) return;
  if (l.status === "DRAFT") await db.listing.delete({ where: { id } });
  else await db.listing.update({ where: { id }, data: { status: "DELETED", featuredUntil: null } });
  revalidatePath("/dashboard");
  revalidatePath("/");
  revalidatePath("/browse");
}
