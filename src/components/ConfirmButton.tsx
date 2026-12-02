"use client";
import { useState } from "react";

// A submit button that asks "Are you sure?" inline before it actually submits.
export default function ConfirmButton({ label, confirmLabel, className = "", icon }: {
  label: string; confirmLabel: string; className?: string; icon?: React.ReactNode;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button type="button" onClick={() => setAsking(true)} className={className}>{icon}{label}</button>
    );
  return (
    <span className="inline-flex items-center gap-2">
      <button type="submit" className="btn bg-red-600 text-white hover:bg-red-700">{confirmLabel}</button>
      <button type="button" onClick={() => setAsking(false)} className="btn-ghost">Cancel</button>
    </span>
  );
}
