import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";
import { env } from "@/lib/env";

const COOKIE = "ttm_session";
const key = () => {
  const secret = process.env.AUTH_SECRET;
  // On the live site a real secret is required; the fallback is for local development only.
  if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32 || secret.startsWith("change-me")))
    throw new Error("AUTH_SECRET must be set to a long random value (openssl rand -hex 32) in production.");
  return new TextEncoder().encode(secret || "dev-secret-change-me");
};

export async function createSession(userId: string) {
  const u = await db.user.findUnique({ where: { id: userId }, select: { sessionVersion: true } });
  const token = await new SignJWT({ sub: userId, v: u?.sessionVersion ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (!payload.sub) return null;
    const user = await db.user.findUnique({ where: { id: payload.sub } });
    // A password reset bumps sessionVersion, which signs out every other device.
    if (!user || (payload.v ?? 0) !== user.sessionVersion) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireUser(next = "/dashboard") {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export function isAdmin(email: string | undefined | null) {
  if (!email) return false;
  return (env("ADMIN_EMAILS") || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .includes(email.toLowerCase());
}

export function isDealer(user: { dealerUntil: Date | null } | null) {
  return !!user?.dealerUntil && user.dealerUntil > new Date();
}
