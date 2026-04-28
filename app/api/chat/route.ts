import { applyProfilePatches, runIntakeAssistant } from "@/lib/anthropic-intake";
import { prisma } from "@/lib/prisma";
import { sanitizeUserInbound, type StoredMessage } from "@/lib/message-format";
import type { ProspectProfile } from "@/lib/types";
import type { Messages } from "@anthropic-ai/sdk/resources";
import { NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  sessionId: z.string().min(8),
  message: z.string().min(1),
});

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { sessionId, message } = parsed.data;
  const row = await prisma.intakeSession.findUnique({ where: { id: sessionId } });

  if (!row) return NextResponse.json({ error: "Session not found" }, { status: 404 });

  let messages: StoredMessage[];
  try {
    messages = JSON.parse(row.messages) as StoredMessage[];
  } catch {
    messages = [];
  }

  let snapshot: ProspectProfile = {};
  try {
    snapshot = JSON.parse(row.profile || "{}") as ProspectProfile;
  } catch {
    snapshot = {};
  }

  const userLine = sanitizeUserInbound(message);

  messages.push({ role: "user", content: userLine });

  const anthMsgs: Messages.MessageCreateParamsNonStreaming["messages"] = messages.map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: m.content,
  }));

  let assistantText: string;
  let merged: ProspectProfile = snapshot;

  try {
    const out = await runIntakeAssistant({
      messages: anthMsgs,
      mergedSnapshot: snapshot,
    });

    merged = applyProfilePatches(snapshot, out.mergedProfilePatches);
    assistantText = out.assistantText;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Model error";
    return NextResponse.json(
      {
        error: msg,
      },
      { status: 502 },
    );
  }

  messages.push({
    role: "assistant",
    content: assistantText,
  });

  if (row.status === "submitted") {
    return NextResponse.json({ error: "Session already submitted" }, { status: 410 });
  }

  const exchangeAfter = row.exchangeCount + 1;
  /** Includes bootstrap exchange; aligns ~15–17 substantive exchanges before refinement */
  const phase = exchangeAfter >= 17 ? "synthesis_optional" : "discovery";

  await prisma.intakeSession.update({
    where: { id: sessionId },
    data: {
      messages: JSON.stringify(messages),
      profile: JSON.stringify(merged),
      exchangeCount: exchangeAfter,
      firmName: merged.firm_profile?.name ?? row.firmName,
      prospectEmail: merged.contact?.email ?? row.prospectEmail,
      status:
        phase === "synthesis_optional"
          ? "awaiting_confirm"
          : row.status === "submitted"
            ? row.status
            : "in_progress",
    },
  });

  return NextResponse.json({
    assistantMessage: assistantText,
    profile: merged,
    exchangeCount: exchangeAfter,
    phase,
  });
}
