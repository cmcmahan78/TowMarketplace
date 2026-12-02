import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

// Local-disk photo storage for development. For production swap this for
// S3 / Cloudflare R2 / Vercel Blob; the rest of the app only uses the URL.
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/heic"]);
export const UPLOAD_DIR = path.join(process.cwd(), process.env.UPLOAD_DIR || "uploads");
const MAX_BYTES = 8 * 1024 * 1024;

export async function savePhotos(files: File[]): Promise<string[]> {
  const dir = UPLOAD_DIR;
  await mkdir(dir, { recursive: true });
  const urls: string[] = [];
  for (const f of files.slice(0, 20)) {
    if (!f || f.size === 0) continue;
    if (!ALLOWED.has(f.type)) throw new Error(`Unsupported image type: ${f.type}`);
    if (f.size > MAX_BYTES) throw new Error("Each photo must be under 8 MB");
    const ext = f.type.split("/")[1].replace("jpeg", "jpg");
    const name = `${crypto.randomUUID()}.${ext}`;
    await writeFile(path.join(dir, name), Buffer.from(await f.arrayBuffer()));
    urls.push(`/uploads/${name}`);
  }
  return urls;
}
