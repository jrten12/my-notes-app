import Anthropic from "@anthropic-ai/sdk";
import type { Messages } from "@anthropic-ai/sdk/resources";
import type { ProspectProfile } from "./types";
import { mergeProspectProfile } from "./merge-profile";
import { INTAKE_SYSTEM_PROMPT } from "./intake-system-prompt";

export const mergeToolDefinition: Messages.ToolUnion = {
  name: "merge_prospect_snapshot",
  description:
    "Merge structured intake observations collected from THIS conversation turn into the living prospect snapshot. Omit keys you cannot support from evidence.",
  input_schema: {
    type: "object",
    properties: {
      firm_profile: {
        type: "object",
        properties: {
          name: { type: "string" },
          headcount_estimate: { type: "number" },
          markets: { type: "array", items: { type: "string" } },
          asset_classes: { type: "array", items: { type: "string" } },
          role_focus: { type: "string" },
        },
      },
      pain_points: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            detail: { type: "string" },
            severity: { type: "number" },
          },
          required: ["title"],
        },
      },
      workflow_targets: {
        type: "array",
        items: {
          type: "object",
          properties: {
            workflow: { type: "string" },
            rationale: { type: "string" },
          },
          required: ["workflow"],
        },
      },
      tech_stack: { type: "array", items: { type: "string" } },
      deal_volume_estimate: { type: "string", enum: ["light", "medium", "heavy"] },
      document_intensity: { type: "string", enum: ["light", "medium", "heavy"] },
      engagement_size_classification: {
        type: "object",
        properties: {
          tool_size: {
            type: "string",
            enum: ["small", "medium", "full_stack"],
          },
          workflow_complexity: {
            type: "string",
            enum: ["single", "multi", "operating_system"],
          },
          deal_volume: {
            type: "string",
            enum: ["light", "medium", "heavy"],
          },
        },
      },
      pricing_inputs: {
        type: "object",
        properties: {
          integrations: { type: "array", items: { type: "string" } },
          estimated_monthly_deals_processed: { type: "number" },
          lp_reporting_touchpoints: { type: "number" },
          underwriting_load: {
            type: "string",
            enum: ["light", "medium", "heavy"],
          },
          notes: { type: "string" },
        },
      },
      contact: {
        type: "object",
        properties: {
          email: { type: "string" },
          name: { type: "string" },
        },
      },
    },
  },
} as Messages.ToolUnion;

function getModel(): string {
  return process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-20250514";
}

export async function runIntakeAssistant(params: {
  messages: Messages.MessageCreateParamsNonStreaming["messages"];
  mergedSnapshot?: ProspectProfile;
}): Promise<{
  assistantText: string;
  mergedProfilePatches: ProspectProfile[];
}> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }

  const client = new Anthropic({ apiKey });
  const patches: ProspectProfile[] = [];
  let working = [...params.messages];
  let safety = 0;

  const snapshotBlock =
    params.mergedSnapshot && Object.keys(params.mergedSnapshot).length
      ? `\n\nLIVE_MERGED_SNAPSHOT (truth for what we already captured; enrich via tools each turn):\n${JSON.stringify(
          params.mergedSnapshot,
          null,
          2,
        )}`
      : "";

  while (safety++ < 10) {
    const resp = await client.messages.create({
      model: getModel(),
      max_tokens: 4096,
      system: INTAKE_SYSTEM_PROMPT + snapshotBlock,
      tools: [mergeToolDefinition],
      messages: working,
    });

    working.push({ role: "assistant", content: resp.content });

    const toolUses = resp.content.filter((b) => b.type === "tool_use") as Array<{
      type: "tool_use";
      id: string;
      name: string;
      input: unknown;
    }>;

    const textParts = resp.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("\n\n");

    if (toolUses.length === 0) {
      return {
        assistantText:
          textParts.trim() ||
          "Thanks — could you share a bit more about your current underwriting stack and where time leaks today?",
        mergedProfilePatches: patches,
      };
    }

    const toolResultBlocks: Messages.ContentBlockParam[] = [];
    for (const tu of toolUses) {
      const input =
        typeof tu.input === "object" && tu.input
          ? (tu.input as Record<string, unknown>)
          : {};
      patches.push(input as ProspectProfile);
      toolResultBlocks.push({
        type: "tool_result",
        tool_use_id: tu.id,
        content: JSON.stringify({ ok: true, recorded_keys: Object.keys(input) }),
      });
    }

    working.push({ role: "user", content: toolResultBlocks });
  }

  return {
    assistantText:
      "We hit a processing limit — please continue; what’s the single slowest step in your reporting cycle today?",
    mergedProfilePatches: patches,
  };
}

export function applyProfilePatches(base: ProspectProfile, patches: ProspectProfile[]): ProspectProfile {
  let m = base;
  for (const p of patches) {
    m = mergeProspectProfile(m, p as unknown as Record<string, unknown>);
  }
  return m;
}
