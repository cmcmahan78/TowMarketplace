"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/auth";
import { allow, TOO_MANY } from "@/lib/ratelimit";
import { later } from "@/lib/notify";
import { layout, sendEmail } from "@/lib/email";
import { REPORT_REASONS } from "@/lib/reports";
import { env } from "@/lib/env";

type ReportState = { error?: string; done?: boolean } | undefined;

export async function reportListing(_: ReportState, fd: FormData): Promise<ReportState> {
  const listingId = String(fd.get("listingId"));
  const user = await requireUser(`/listing/${listingId}`);
  const parsed = z.object({
    reason: z.enum(Object.keys(REPORT_REASONS) as [keyof typeof REPORT_REASONS], { message: "Choose a reason" }),
    details: z.string().trim().max(1000).optional(),
  }).safeParse({ reason: fd.get("reason"), details: fd.get("details") || undefined });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const l = await db.listing.findUnique({ where: { id: listingId } });
  if (!l) return { error: "This listing no longer exists." };
  if (l.sellerId === user.id) return { error: "You can't report your own listing." };
  if (!(await allow([{ key: `report:user:${user.id}`, max: 10, windowMinutes: 1440 }]))) return { error: TOO_MANY };

  const existing = await db.report.findUnique({ where: { listingId_reporterId: { listingId, reporterId: user.id } } });
  await db.report.upsert({
    where: { listingId_reporterId: { listingId, reporterId: user.id } },
    create: { listingId, reporterId: user.id, reason: parsed.data.reason, details: parsed.data.details },
    update: { reason: parsed.data.reason, details: parsed.data.details, status: "OPEN", resolvedAt: null },
  });

  // Let the admins know (only for a new report, and only once email is set up).
  if (!existing) {
    const admins = (env("ADMIN_EMAILS") || "").split(",").map((e) => e.trim()).filter(Boolean);
    const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
    later(async () => {
      for (const to of admins) {
        const { html, text } = layout({
          heading: "A listing was reported",
          lines: [`"${l.title}"`, `Reason: ${REPORT_REASONS[parsed.data.reason]}`, ...(parsed.data.details ? [`Details: ${parsed.data.details}`] : [])],
          cta: { label: "Review reports", url: `${appUrl}/admin#reports` },
          footer: "You're getting this because you're a TowTruckMarket admin.",
        });
        await sendEmail({ to, subject: `Listing reported: ${l.title}`, html, text });
      }
    });
  }
  return { done: true };
}

/** Admin: remove the listing (and close its reports) or dismiss its reports. */
export async function resolveReports(fd: FormData) {
  const user = await requireUser("/admin");
  if (!isAdmin(user.email)) return;
  const listingId = String(fd.get("listingId"));
  const action = String(fd.get("action"));
  if (action === "remove") {
    await db.$transaction([
      db.listing.update({ where: { id: listingId }, data: { status: "REMOVED", featuredUntil: null } }),
      db.report.updateMany({ where: { listingId, status: "OPEN" }, data: { status: "ACTIONED", resolvedAt: new Date() } }),
    ]);
  } else if (action === "dismiss") {
    await db.report.updateMany({ where: { listingId, status: "OPEN" }, data: { status: "DISMISSED", resolvedAt: new Date() } });
  }
  revalidatePath("/admin");
  revalidatePath(`/listing/${listingId}`);
}
