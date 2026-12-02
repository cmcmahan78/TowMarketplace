import Link from "next/link";
import { MailX } from "lucide-react";

export const metadata = { title: "Emails turned off" };

export default async function Unsubscribed({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  const { invalid } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <MailX className="mx-auto h-10 w-10 text-brand" aria-hidden />
      <h1 className="display mt-3 text-3xl font-bold">{invalid ? "That link didn't work" : "Emails turned off"}</h1>
      <p className="mt-2 text-black/60">
        {invalid
          ? "The unsubscribe link is invalid or incomplete. You can turn emails off from your Account page instead."
          : "You won't get notification emails from TowTruckMarket anymore. You can turn them back on any time from your Account page."}
      </p>
      <Link href="/account" className="btn-primary mt-6">Go to Account</Link>
    </div>
  );
}
