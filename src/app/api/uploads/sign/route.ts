import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { signUploads, usingSupabaseStorage } from "@/lib/storage";

// Gives a signed-in seller one-time upload links for their listing photos.
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  if (!usingSupabaseStorage()) return NextResponse.json({ error: "Direct uploads are off." }, { status: 400 });
  const body = (await req.json().catch(() => ({}))) as { types?: unknown };
  const types = Array.isArray(body.types) ? body.types.filter((t): t is string => typeof t === "string") : [];
  if (types.length === 0 || types.length > 20) return NextResponse.json({ error: "Choose 1 to 20 photos." }, { status: 400 });
  try {
    return NextResponse.json({ uploads: await signUploads(user.id, types) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
