"use client";
import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { updateProfile } from "@/app/actions/auth";

export default function ProfileForm({ name, companyName, phone, emailNotifications }: { name: string; companyName: string | null; phone: string | null; emailNotifications: boolean }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="card mt-6 space-y-3 p-4">
      <p className="font-semibold">Your details</p>
      {!phone && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">Add a phone number so buyers who unlock your listings can call you.</p>}
      <div><label className="label" htmlFor="p-name">Name</label><input id="p-name" name="name" defaultValue={name} required className="input" autoComplete="name" /></div>
      <div><label className="label" htmlFor="p-company">Company (optional)</label><input id="p-company" name="companyName" defaultValue={companyName ?? ""} className="input" autoComplete="organization" /></div>
      <div><label className="label" htmlFor="p-phone">Phone</label><input id="p-phone" name="phone" type="tel" defaultValue={phone ?? ""} className="input" autoComplete="tel" /></div>
      <label className="flex items-start gap-3 rounded-lg border border-black/10 p-3 text-sm">
        <input type="checkbox" name="emailNotifications" defaultChecked={emailNotifications} className="mt-0.5 h-5 w-5 flex-none accent-[#1d5bd8]" />
        <span><span className="font-semibold">Email me about my listings</span><br />
          <span className="text-black/60">When someone saves one, messages me, or a listing is about to expire.</span></span>
      </label>
      {state?.error && <p className="rounded bg-red-100 p-2 text-sm text-red-800">{state.error}</p>}
      {"saved" in (state ?? {}) && <p className="flex items-center gap-1.5 text-sm text-green-800"><CheckCircle2 className="h-4 w-4" aria-hidden />Saved</p>}
      <button disabled={pending} className="btn-dark w-full">{pending ? "Saving…" : "Save details"}</button>
    </form>
  );
}
