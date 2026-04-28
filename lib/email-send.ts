import { Resend } from "resend";
import type { PricingResult } from "./types";
import type { ProspectProfile } from "./types";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function prospectEmailHtml(opts: {
  firmName?: string;
  summary: string;
  pricing: PricingResult;
}): string {
  const headline = opts.firmName ? esc(opts.firmName) : "there";
  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width"/><title>Your estimate</title></head>
<body style="margin:0;font-family:Georgia,serif;background:#1a1917;color:#f4f2ed;line-height:1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px;">
    <tr><td align="center">
      <table width="600" style="background:#242320;border:1px solid rgba(244,241,234,0.08);padding:28px;">
        <tr><td style="font-size:22px;color:#bfb08a;font-family:Georgia,serif;">Client intake acknowledgement</td></tr>
        <tr><td style="padding-top:12px;font-size:15px;color:#f4f2ed;font-family:-apple-system,Segoe UI,sans-serif;">
          Dear ${headline},<br/><br/>
          Here's what we heard and where we think your recurring investment lands. A partner reviews every submission within 24 hours.
        </td></tr>
        <tr><td style="padding-top:22px;color:#bfb08a;font-size:17px;font-family:Georgia,serif;">Investment band (estimated)</td></tr>
        <tr><td style="padding-top:6px;color:#eae6df;font-family:-apple-system,sans-serif;font-size:15px;">
          $${opts.pricing.monthly_low.toLocaleString()} – $${opts.pricing.monthly_high.toLocaleString()} / month
        </td></tr>
        <tr><td style="padding-top:18px;color:#bfb08a;font-size:17px;font-family:Georgia,serif;">Line items</td></tr>
        <tr><td style="padding-top:10px;color:#eae6df;font-family:-apple-system,sans-serif;font-size:14px;">
          ${opts.pricing.line_items
            .map(
              (li) =>
                `<p style="margin:0 0 10px 0;"><strong>${esc(li.label)}</strong>: $${li.low}-${li.high} ${esc(li.unit_label ?? "")}<br/><span style="color:#cbc4b9;">${esc(li.explanation)}</span></p>`,
            )
            .join("")}
          <p style="margin:12px 0 0;font-size:13px;color:#a39e94;">Confidence: ${esc(opts.pricing.confidence)} • ${esc(
            opts.pricing.dimensions_summary,
          )}</p>
        </td></tr>
        <tr><td style="padding-top:22px;color:#bfb08a;font-size:17px;font-family:Georgia,serif;">Engagement framing</td></tr>
        <tr><td style="padding-top:10px;color:#eae6df;font-family:Georgia,serif;font-size:14px;width:544px;">
          ${opts.summary.split(/\n+/).filter(Boolean).map((p) => `<p style="margin:0 0 12px 0;">${esc(p.trim())}</p>`).join("")}
        </td></tr>
        <tr><td style="padding-top:26px;color:#cbc4b9;font-family:-apple-system,sans-serif;font-size:13px;">— Boutique AI Consulting</td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

export function partnerAlertHtml(opts: {
  sessionId: string;
  prospectEmail?: string;
  profile: ProspectProfile;
  pricing: PricingResult;
  summary: string;
}): string {
  return `
<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/></head>
<body style="margin:0;font-family:ui-monospace,Consolas,sans-serif;background:#111;color:#eaeaea;font-size:13px;line-height:1.5;">
  <div style="padding:22px;">
    <div style="color:#bfb08a;font-size:17px;margin-bottom:8px;font-family:Georgia,serif;">New intake submission</div>
    <div>Session</div><pre style="background:#1a1a1a;padding:10px;border:1px solid #333;border-radius:6px;">${esc(
      opts.sessionId,
    )}</pre>
    <div>Prospect email</div><pre style="background:#1a1a1a;padding:10px;border:1px solid #333;border-radius:6px;">${esc(
      opts.prospectEmail ?? "",
    )}</pre>
    <div style="margin-top:12px;">Structured snapshot</div>
    <pre style="background:#1a1a1a;padding:10px;border:1px solid #333;border-radius:6px;white-space:pre-wrap">${esc(
      JSON.stringify(opts.profile, null, 2),
    )}</pre>
    <div style="margin-top:12px;">Pricing engine</div>
    <pre style="background:#1a1a1a;padding:10px;border:1px solid #333;border-radius:6px">${esc(
      JSON.stringify(opts.pricing, null, 2),
    )}</pre>
    <div style="margin-top:12px;color:#bfb08a;font-family:Georgia,serif;font-size:16px;">Draft engagement framing</div>
    <div style="color:#eae6df;font-family:Georgia,serif;font-size:14px;margin-top:8px;white-space:pre-wrap">${esc(opts.summary)}</div>
  </div>
</body></html>`;
}

export async function sendEmails(args: {
  prospectTo?: string;
  partnerSubject: string;
  prospectSubject: string;
  partnerHtml: string;
  prospectHtml: string;
}): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const partnerAddr = process.env.PARTNER_ALERT_EMAIL;

  if (!key || !from) {
    return { ok: false, error: "Email not configured (RESEND_API_KEY / EMAIL_FROM)" };
  }

  const resend = new Resend(key);

  if (partnerAddr) {
    await resend.emails.send({
      from,
      to: partnerAddr.split(",").map((s) => s.trim()),
      subject: args.partnerSubject,
      html: args.partnerHtml,
    });
  }

  if (args.prospectTo) {
    await resend.emails.send({
      from,
      to: args.prospectTo,
      subject: args.prospectSubject,
      html: args.prospectHtml,
    });
  }

  return { ok: true };
}
