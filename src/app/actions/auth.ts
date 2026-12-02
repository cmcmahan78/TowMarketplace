"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";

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
