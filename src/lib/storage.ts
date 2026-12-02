import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

// Listing photo storage.
// - Live site: Supabase Storage (public bucket), when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.
// - Local development: the uploads/ folder, served by src/app/uploads/[file]/route.ts.
// The rest of the app only stores and shows the returned URLs.

export const UPLOAD_DIR = path.join(process.cwd(), process.env.UPLOAD_DIR || "uploads");
export const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || "listing-photos";
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PHOTOS = 20;

// Names we use, with fallbacks to the names Supabase's Vercel integration sets.
const supabase = () => {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  return url && key ? { url, key } : null;
};
export const usingSupabaseStorage = () => !!supabase();

// Identify the image from its first bytes instead of trusting the browser's label.
function sniff(buf: Buffer): { ext: string; type: string } | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", type: "image/png" };
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

async function put(name: string, buf: Buffer, type: string): Promise<string> {
  const sb = supabase();
  if (!sb) {
    const flat = path.basename(name); // the local photo route serves flat file names only
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, flat), buf);
    return `/uploads/${flat}`;
  }
  const res = await fetch(`${sb.url}/storage/v1/object/${SUPABASE_BUCKET}/${name}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${sb.key}`,
      apikey: sb.key,
      "content-type": type,
      "cache-control": "31536000",
      "x-upsert": "false",
    },
    body: new Uint8Array(buf),
  });
  if (!res.ok) {
    console.error("[photo upload] Supabase Storage", res.status, await res.text().catch(() => ""));
    throw new Error("Photo upload failed. Please try again.");
  }
  return `${sb.url}/storage/v1/object/public/${SUPABASE_BUCKET}/${name}`;
}

export async function savePhotos(files: File[]): Promise<string[]> {
  const urls: string[] = [];
  for (const f of files.slice(0, MAX_PHOTOS)) {
    if (!f || f.size === 0) continue;
    if (f.size > MAX_BYTES) throw new Error("Each photo must be under 8 MB");
    const buf = Buffer.from(await f.arrayBuffer());
    const kind = sniff(buf);
    if (!kind) throw new Error(`"${f.name}" isn't a JPEG, PNG or WebP photo`);
    const day = new Date().toISOString().slice(0, 10);
    urls.push(await put(`${day}/${crypto.randomUUID()}.${kind.ext}`, buf, kind.type));
  }
  return urls;
}

// ---- Direct browser uploads (used on the live site) ----------------------------------
// Vercel limits a request to 4.5 MB, so the browser uploads photos straight to Supabase
// using one-time signed URLs, into a folder named after the seller. The server then checks
// each uploaded file really is an image before attaching it to a listing.

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const publicBase = (url: string) => `${url}/storage/v1/object/public/${SUPABASE_BUCKET}/`;

export async function signUploads(userId: string, types: string[]): Promise<{ uploadUrl: string; publicUrl: string }[]> {
  const sb = supabase();
  if (!sb) throw new Error("Photo storage is not configured.");
  const day = new Date().toISOString().slice(0, 10);
  return Promise.all(types.slice(0, MAX_PHOTOS).map(async (type) => {
    const ext = EXT[type];
    if (!ext) throw new Error("Photos must be JPEG, PNG or WebP.");
    const objectPath = `${userId}/${day}/${crypto.randomUUID()}.${ext}`;
    const res = await fetch(`${sb.url}/storage/v1/object/upload/sign/${SUPABASE_BUCKET}/${objectPath}`, {
      method: "POST",
      headers: { authorization: `Bearer ${sb.key}`, apikey: sb.key, "content-type": "application/json" },
      body: "{}",
    });
    if (!res.ok) throw new Error(`Could not prepare upload (${res.status})`);
    const { url } = (await res.json()) as { url: string };
    return { uploadUrl: `${sb.url}/storage/v1${url}`, publicUrl: publicBase(sb.url) + objectPath };
  }));
}

/** Accept only photos this seller uploaded to our bucket that really are images. */
export async function verifyUploads(userId: string, urls: string[]): Promise<string[]> {
  const sb = supabase();
  if (!sb || urls.length === 0) return [];
  const mine = publicBase(sb.url) + `${userId}/`;
  const ok: string[] = [];
  for (const u of urls.slice(0, MAX_PHOTOS)) {
    if (!u.startsWith(mine) || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(u.slice(mine.length)))
      throw new Error("One of the photos didn't upload correctly. Please add it again.");
    const head = await fetch(u, { headers: { range: "bytes=0-15" }, cache: "no-store" });
    const buf = Buffer.from(await head.arrayBuffer());
    if (!head.ok || !sniff(buf)) {
      await fetch(`${sb.url}/storage/v1/object/${SUPABASE_BUCKET}/${u.slice(publicBase(sb.url).length)}`, {
        method: "DELETE", headers: { authorization: `Bearer ${sb.key}`, apikey: sb.key },
      }).catch(() => {});
      throw new Error("One of the files isn't a JPEG, PNG or WebP photo.");
    }
    ok.push(u);
  }
  return ok;
}
