import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { GOOGLE, OAUTH_COOKIE, appUrl, googleClientId, googleClientSecret, googleEnabled, redirectUri, safeNext } from "@/lib/google";

type GoogleUser = { sub: string; email?: string; email_verified?: boolean; name?: string; given_name?: string };

// Step 2: Google sends the browser back here with a one-time code.
export async function GET(req: Request) {
  const fail = (why: string) => {
    console.warn("[google sign-in]", why);
    const r = NextResponse.redirect(`${appUrl()}/login?error=google_failed`);
    r.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
    return r;
  };
  if (!googleEnabled()) return NextResponse.redirect(`${appUrl()}/login?error=google_unavailable`);

  const params = new URL(req.url).searchParams;
  const jar = await cookies();
  let saved: { state: string; verifier: string; next: string };
  try {
    saved = JSON.parse(jar.get(OAUTH_COOKIE)?.value || "");
  } catch {
    return fail("missing state cookie");
  }
  const state = params.get("state") || "";
  if (!state || state.length !== saved.state.length || !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(saved.state)))
    return fail("state mismatch");
  if (params.get("error")) return fail(`google returned ${params.get("error")}`); // e.g. the person pressed Cancel
  const code = params.get("code");
  if (!code) return fail("no code");

  // Exchange the code for an access token, then read the person's profile.
  const tokenRes = await fetch(GOOGLE.tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: googleClientId()!, client_secret: googleClientSecret()!,
      redirect_uri: redirectUri(), grant_type: "authorization_code", code_verifier: saved.verifier,
    }),
  });
  if (!tokenRes.ok) return fail(`token exchange ${tokenRes.status}`);
  const { access_token } = (await tokenRes.json()) as { access_token?: string };
  if (!access_token) return fail("no access token");
  const infoRes = await fetch(GOOGLE.userinfoUrl, { headers: { authorization: `Bearer ${access_token}` } });
  if (!infoRes.ok) return fail(`userinfo ${infoRes.status}`);
  const g = (await infoRes.json()) as GoogleUser;
  if (!g.sub || !g.email) return fail("profile missing id or email");
  const email = g.email.toLowerCase();

  // Find or create the account. Only link to an existing email account when Google has verified the email.
  let user = await db.user.findUnique({ where: { googleId: g.sub } });
  if (!user) {
    const byEmail = await db.user.findUnique({ where: { email } });
    if (byEmail) {
      if (!g.email_verified) return fail("unverified email matches existing account");
      user = await db.user.update({ where: { id: byEmail.id }, data: { googleId: g.sub } });
    } else {
      user = await db.user.create({ data: { email, googleId: g.sub, name: g.name || g.given_name || email.split("@")[0] } });
    }
  }

  await createSession(user.id);
  const res = NextResponse.redirect(`${appUrl()}${safeNext(saved.next)}`);
  res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
  return res;
}
