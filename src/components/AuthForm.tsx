"use client";
import { useActionState } from "react";
import Link from "next/link";
import { login, signup } from "@/app/actions/auth";
import GoogleButton from "./GoogleButton";

export default function AuthForm({ mode, next, error }: { mode: "login" | "signup"; next?: string; error?: string }) {
  const [state, action, pending] = useActionState(mode === "login" ? login : signup, undefined);
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <form action={action} className="card mx-auto mt-10 max-w-md space-y-4 p-6">
      <h1 className="display text-3xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
      {error && (
        <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-800">
          {error === "google_unavailable" ? "Google sign-in isn't set up on this site yet. Use your email instead." : "Google sign-in didn't finish. Please try again."}
        </p>
      )}
      <GoogleButton next={next} />
      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-black/40">
        <span className="h-px flex-1 bg-black/10" />or use your email<span className="h-px flex-1 bg-black/10" />
      </div>
      <input type="hidden" name="next" value={next ?? ""} />
      {mode === "signup" && (
        <>
          <div><label className="label">Name or company</label><input name="name" required className="input" autoComplete="name" /></div>
          <div><label className="label">Phone (shown to buyers who contact you)</label><input name="phone" type="tel" className="input" autoComplete="tel" /></div>
        </>
      )}
      <div><label className="label">Email</label><input name="email" type="email" required className="input" autoComplete="email" /></div>
      <div><label className="label">Password</label><input name="password" type="password" required minLength={mode === "signup" ? 8 : 1} className="input"
        autoComplete={mode === "login" ? "current-password" : "new-password"} /></div>
      {mode === "login" && <p className="-mt-2 text-right text-sm"><Link href="/forgot-password" className="text-brand hover:underline">Forgot password?</Link></p>}
      {mode === "signup" && (
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>Website<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label>
        </div>
      )}
      {state?.error && <p className="rounded bg-red-100 p-2 text-sm text-red-800">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full">{pending ? "…" : mode === "login" ? "Log in" : "Create account"}</button>
      <p className="text-center text-sm text-black/60">
        {mode === "login" ? <>New here? <Link href={`/signup${q}`} className="font-semibold underline">Create an account</Link></>
          : <>Already have an account? <Link href={`/login${q}`} className="font-semibold underline">Log in</Link></>}
      </p>
    </form>
  );
}
