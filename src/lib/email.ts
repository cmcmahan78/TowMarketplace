import { env } from "@/lib/env";
// Email sending through Resend (https://resend.com). Without RESEND_API_KEY, emails are
// skipped (and noted in the server log), so the site works before email is set up.
const API = process.env.RESEND_API_URL || "https://api.resend.com/emails"; // override only for tests
const FROM = () => env("EMAIL_FROM") || "TowTruckMarket <notifications@towtruckmarket.com>";

export type Email = { to: string; subject: string; html: string; text: string; unsubscribeUrl?: string };

export async function sendEmail(e: Email): Promise<boolean> {
  const key = env("RESEND_API_KEY");
  if (!key) {
    console.info(`[email skipped: no RESEND_API_KEY] "${e.subject}"`);
    return false;
  }
  const headers: Record<string, string> = {};
  if (e.unsubscribeUrl) {
    headers["List-Unsubscribe"] = `<${e.unsubscribeUrl}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from: FROM(), to: [e.to], subject: e.subject, html: e.html, text: e.text, headers }),
    });
    if (!res.ok) console.error("[email] Resend error", res.status, (await res.text()).slice(0, 300));
    return res.ok;
  } catch (err) {
    console.error("[email] send failed", err);
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Branded, phone-friendly email layout. `lines` are plain-text paragraphs. */
export function layout(o: { heading: string; lines: string[]; cta?: { label: string; url: string }; footer: string; unsubscribeUrl?: string }) {
  const p = o.lines.map((l) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:#1f2a44">${esc(l)}</p>`).join("");
  const btn = o.cta
    ? `<p style="margin:22px 0 6px"><a href="${esc(o.cta.url)}" style="display:inline-block;background:#1d5bd8;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:12px 22px;border-radius:8px">${esc(o.cta.label)}</a></p>`
    : "";
  const unsub = o.unsubscribeUrl ? ` <a href="${esc(o.unsubscribeUrl)}" style="color:#6b7690">Turn off these emails</a>.` : "";
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f5f8fc;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f8fc;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e3e8f0">
<tr><td style="background:#0b1f44;padding:18px 24px;font-weight:800;font-size:20px;letter-spacing:.5px;color:#ffffff">TOWTRUCK<span style="color:#8ab8ff">MARKET</span></td></tr>
<tr><td style="padding:26px 24px 20px"><h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#0b1f44">${esc(o.heading)}</h1>${p}${btn}</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #eef1f6;font-size:13px;line-height:1.5;color:#6b7690">${esc(o.footer)}${unsub}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [o.heading, "", ...o.lines, ...(o.cta ? ["", `${o.cta.label}: ${o.cta.url}`] : []), "", o.footer, ...(o.unsubscribeUrl ? [`Turn off these emails: ${o.unsubscribeUrl}`] : [])].join("\n");
  return { html, text };
}
