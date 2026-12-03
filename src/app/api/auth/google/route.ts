import crypto from "crypto";
import { NextResponse } from "next/server";
import { GOOGLE, OAUTH_COOKIE, appUrl, googleClientId, googleEnabled, redirectUri, safeNext } from "@/lib/google";

// Step 1: send the browser to Google's account chooser.
export async function GET(req: Request) {
  const next = safeNext(new URL(req.url).searchParams.get("next"));
  if (!googleEnabled()) return NextResponse.redirect(`${appUrl()}/login?error=google_unavailable`);

  const state = crypto.randomBytes(24).toString("base64url");
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");

  const url = new URL(GOOGLE.authUrl);
  url.search = new URLSearchParams({
    client_id: googleClientId()!,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  const res = NextResponse.redirect(url.toString());
  res.cookies.set(OAUTH_COOKIE, JSON.stringify({ state, verifier, next }), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/auth/google", maxAge: 600,
  });
  return res;
}
