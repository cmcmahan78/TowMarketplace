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

const supabase = () => {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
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
