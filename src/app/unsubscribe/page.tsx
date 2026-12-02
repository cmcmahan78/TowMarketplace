import { MailX } from "lucide-react";

export const metadata = { title: "Turn off emails", robots: { index: false } };

export default async function Unsubscribe({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <MailX className="mx-auto h-10 w-10 text-brand" aria-hidden />
      <h1 className="display mt-3 text-3xl font-bold">Turn off notification emails?</h1>
      <p className="mt-2 text-black/60">You'll stop getting emails when someone saves or messages about your listings, and reminders before a listing expires.</p>
      <form method="post" action={`/api/notifications/unsubscribe?t=${encodeURIComponent(t)}`} className="mt-6">
        <button className="btn-primary w-full">Turn off emails</button>
      </form>
    </div>
  );
}
