// One-time Supabase setup: creates the public bucket for listing photos.
// Run with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set:  npm run supabase:setup
const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.SUPABASE_BUCKET || "listing-photos";

async function main() {
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  const headers = { authorization: `Bearer ${key}`, apikey: key, "content-type": "application/json" };
  const existing = await fetch(`${url}/storage/v1/bucket/${bucket}`, { headers });
  if (existing.ok) return console.log(`Bucket "${bucket}" already exists.`);
  const res = await fetch(`${url}/storage/v1/bucket`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      id: bucket, name: bucket, public: true,
      file_size_limit: 8 * 1024 * 1024,
      allowed_mime_types: ["image/jpeg", "image/png", "image/webp"],
    }),
  });
  if (!res.ok) throw new Error(`Could not create bucket: ${res.status} ${await res.text()}`);
  console.log(`Created public bucket "${bucket}" for listing photos.`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
