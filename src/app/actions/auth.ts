"use server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { layout, sendEmail } from "@/lib/email";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { allow, clientIp, TOO_MANY } from "@/lib/ratelimit";

export type FormState = { error?: string } | undefined;

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/dashboard";
};

const SignupSchema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().trim().optional(),
});

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  // Bot trap: a hidden "website" field people never see. Bots fill it in.
  if (String(fd.get("website") || "")) return { error: "Something went wrong. Please try again." };
  if (!(await allow([{ key: `signup:ip:${await clientIp()}`, max: 5, windowMinutes: 60 }]))) return { error: TOO_MANY };
  const parsed = SignupSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password, phone } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) return { error: "An account with that email already exists" };
  const user = await db.user.create({
    data: { name, email, phone: phone || null, passwordHash: await bcrypt.hash(password, 10) },
  });
  await createSession(user.id);
  redirect(safeNext(fd.get("next")));
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const ok = await allow([
    { key: `login:ip:${await clientIp()}`, max: 20, windowMinutes: 15 },
    { key: `login:email:${email}`, max: 8, windowMinutes: 15 },
  ]);
  if (!ok) return { error: TOO_MANY };
  const user = await db.user.findUnique({ where: { email } });
  if (user && !user.passwordHash) return { error: "This account signs in with Google. Use Continue with Google." };
  if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) return { error: "Wrong email or password" };
  await createSession(user.id);
  redirect(safeNext(fd.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

const ProfileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  companyName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
});

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState & { saved?: boolean }> {
  const { requireUser } = await import("@/lib/auth");
  const user = await requireUser("/account");
  const parsed = ProfileSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, companyName, phone } = parsed.data;
  const emailNotifications = fd.get("emailNotifications") === "on";
  await db.user.update({ where: { id: user.id }, data: { name, companyName: companyName || null, phone: phone || null, emailNotifications } });
  return { saved: true };
}

// ---- Forgot password ------------------------------------------------------------------
const RESET_MINUTES = 60;
const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

export async function requestPasswordReset(_: (FormState & { sent?: boolean }) | undefined, fd: FormData): Promise<FormState & { sent?: boolean }> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) return { error: "Enter a valid email" };
  const ok = await allow([
    { key: `reset:ip:${await clientIp()}`, max: 10, windowMinutes: 60 },
    { key: `reset:email:${email}`, max: 3, windowMinutes: 60 },
  ]);
  if (!ok) return { error: TOO_MANY };
  const user = await db.user.findUnique({ where: { email } });
  if (user) {
    const token = crypto.randomBytes(32).toString("base64url");
    await db.passwordReset.create({
      data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000) },
    });
    const url = `${(process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "")}/reset-password?token=${token}`;
    const { html, text } = layout({
      heading: "Reset your password",
      lines: [
        "Someone (hopefully you) asked to reset the password for your TowTruckMarket account.",
        `This link works once and expires in ${RESET_MINUTES} minutes. If you didn't ask for this, you can ignore this email.`,
      ],
      cta: { label: "Choose a new password", url },
      footer: "You're getting this because a password reset was requested for your account.",
    });
    const sent = await sendEmail({ to: user.email, subject: "Reset your TowTruckMarket password", html, text });
    if (!sent && process.env.NODE_ENV !== "production") console.info(`[dev] password reset link for ${user.email}: ${url}`);
  }
  // Same answer either way, so this page can't be used to check who has an account.
  return { sent: true };
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") || "");
  const password = String(fd.get("password") || "");
  if (password.length < 8) return { error: "Password must be at least 8 characters" };
  if (password !== String(fd.get("confirm") || "")) return { error: "The two passwords don't match" };
  if (!(await allow([{ key: `resetuse:ip:${await clientIp()}`, max: 20, windowMinutes: 60 }]))) return { error: TOO_MANY };
  const r = await db.passwordReset.findUnique({ where: { tokenHash: sha256(token) } });
  if (!r || r.usedAt || r.expiresAt < new Date()) return { error: "This reset link has expired or was already used. Request a new one." };
  await db.$transaction([
    db.user.update({ where: { id: r.userId }, data: { passwordHash: await bcrypt.hash(password, 10), sessionVersion: { increment: 1 } } }),
    db.passwordReset.updateMany({ where: { userId: r.userId, usedAt: null }, data: { usedAt: new Date() } }),
  ]);
  await createSession(r.userId); // signed in here; every other device is signed out
  redirect("/account?reset=1");
}
