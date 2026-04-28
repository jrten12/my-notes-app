import { buildEngagementSummary } from "@/lib/engagement-summary";
import { partnerAlertHtml, prospectEmailHtml, sendEmails } from "@/lib/email-send";
import { parseFirmName, parseProspectEmail } from "@/lib/message-format";
import { prisma } from "@/lib/prisma";
import { runPricingEngine } from "@/lib/pricing-engine";
import type { ProspectProfile } from "@/lib/types";
import { NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  sessionId: z.string().min(8),
  profileOverride: z.any().optional(),
});

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { sessionId } = parsed.data;
  const row = await prisma.intakeSession.findUnique({ where: { id: sessionId } });
  if (!row) return NextResponse.json({ error: "Session not found" }, { status: 404 });

  let profile: ProspectProfile = {};
  try {
    profile = JSON.parse(row.profile || "{}") as ProspectProfile;
  } catch {
    profile = {};
  }

  if (parsed.data.profileOverride && typeof parsed.data.profileOverride === "object") {
    profile = { ...profile, ...(parsed.data.profileOverride as ProspectProfile) };
  }

  const pricing = runPricingEngine(profile);
  const summary = buildEngagementSummary(profile, pricing);

  await prisma.intakeSession.update({
    where: { id: sessionId },
    data: {
      pricing: JSON.stringify(pricing),
      summary,
      status: "submitted",
      profile: JSON.stringify(profile),
    },
  });

  const prospectTo = parseProspectEmail(profile);
  const firmName = parseFirmName(profile);

  const prospectHtml = prospectEmailHtml({ firmName, summary, pricing });
  const partnerHtml = partnerAlertHtml({
    sessionId,
    prospectEmail: prospectTo,
    profile,
    pricing,
    summary,
  });

  await sendEmails({
    prospectSubject: firmName ? `Your estimate — ${firmName}` : "Your estimate — bespoke AI stewardship",
    partnerSubject: `[Intake] ${firmName ?? "New submission"}`,
    prospectHtml,
    partnerHtml,
    prospectTo,
  }).catch(() => undefined);

  return NextResponse.json({
    pricing,
    summary,
  });
}
