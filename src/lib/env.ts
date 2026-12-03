// Read a server setting by name, ignoring capitalization ("Google_Client_ID" counts as
// GOOGLE_CLIENT_ID). Vercel doesn't allow renaming protected settings, so this keeps a
// differently-capitalized entry from silently switching a feature off.
export function env(name: string): string | undefined {
  const exact = process.env[name];
  if (exact) return exact;
  const want = name.toUpperCase();
  for (const [k, v] of Object.entries(process.env)) if (v && k.toUpperCase() === want) return v;
  return undefined;
}
