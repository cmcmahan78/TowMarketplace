"use client";
import { useActionState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { requestPasswordReset, resetPassword } from "@/app/actions/auth";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  if (state?.sent)
    return (
      <div className="card mx-auto mt-10 max-w-md space-y-3 p-6 text-center">
        <MailCheck className="mx-auto h-10 w-10 text-brand" aria-hidden />
        <h1 className="display text-3xl font-bold">Check your email</h1>
        <p className="text-black/65">If an account uses that email, we sent a link to reset the password. It expires in 1 hour.</p>
        <Link href="/login" className="btn-ghost">Back to log in</Link>
      </div>
    );
  return (
    <form action={action} className="card mx-auto mt-10 max-w-md space-y-4 p-6">
      <h1 className="display text-3xl font-bold">Forgot your password?</h1>
      <p className="text-sm text-black/60">Enter your email and we&apos;ll send you a link to choose a new one.</p>
      <div><label className="label" htmlFor="fp-email">Email</label><input id="fp-email" name="email" type="email" required className="input" autoComplete="email" /></div>
      {state?.error && <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-800">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Sending…" : "Send reset link"}</button>
      <p className="text-center text-sm"><Link href="/login" className="text-black/60 underline">Back to log in</Link></p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, undefined);
  return (
    <form action={action} className="card mx-auto mt-10 max-w-md space-y-4 p-6">
      <h1 className="display text-3xl font-bold">Choose a new password</h1>
      <input type="hidden" name="token" value={token} />
      <div><label className="label" htmlFor="rp-pw">New password</label><input id="rp-pw" name="password" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      <div><label className="label" htmlFor="rp-pw2">Type it again</label><input id="rp-pw2" name="confirm" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      {state?.error && (
        <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-800">
          {state.error}{state.error.includes("expired") && <> <Link href="/forgot-password" className="font-semibold underline">Send a new link</Link></>}
        </p>
      )}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Saving…" : "Save new password"}</button>
      <p className="text-center text-xs text-black/50">For your security, this signs you out on every other device.</p>
    </form>
  );
}
