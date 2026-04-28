import type { PricingConfidence, PricingResult, ProspectProfile } from "./types";

/** Deterministic estimate from classified dimensions + completeness heuristics. */

function coerceBand(s: unknown): "light" | "medium" | "heavy" | undefined {
  if (typeof s !== "string") return undefined;
  const x = s.toLowerCase().trim();
  if (x === "light" || x === "medium" || x === "heavy") return x;
  return undefined;
}

function confidenceFromProfile(p: ProspectProfile): PricingConfidence {
  const hasFirm = Boolean(p.firm_profile?.name?.trim());
  const hasPain = Array.isArray(p.pain_points) && p.pain_points.length >= 2;
  const hasClass = Boolean(p.engagement_size_classification?.tool_size);
  const hasVolume = Boolean(coerceBand(p.deal_volume_estimate) || coerceBand(p.document_intensity));
  const score = [hasFirm, hasPain, hasClass, hasVolume].filter(Boolean).length;
  if (score <= 1) return "low";
  if (score <= 3) return "medium";
  return "high";
}

function span(
  dim: number,
  loA: number,
  hiA: number,
): { low: number; high: number } {
  const t = Math.min(1, Math.max(0, dim));
  return {
    low: Math.round(loA + (hiA - loA) * t * 0.45),
    high: Math.round(loA + (hiA - loA) * (0.55 + t * 0.45)),
  };
}

/** dim 0-1 aggregates from tool size, workflow, volume */
function aggregateDim(p: ProspectProfile): {
  tool: number;
  workflow: number;
  volume: number;
} {
  const esc = p.engagement_size_classification ?? {};
  const toolMap: Record<string, number> = { small: 0, medium: 0.45, full_stack: 1 };
  const wfMap: Record<string, number> = {
    single: 0,
    multi: 0.5,
    operating_system: 1,
  };
  const volMap: Record<string, number> = { light: 0, medium: 0.45, heavy: 1 };

  const tool =
    toolMap[String(esc.tool_size ?? "").toLowerCase() as keyof typeof toolMap] ?? 0.35;
  const workflow =
    wfMap[String(esc.workflow_complexity ?? "").toLowerCase() as keyof typeof wfMap] ??
    0.35;
  const dv =
    coerceBand(p.deal_volume_estimate) ??
    coerceBand(esc.deal_volume) ??
    coerceBand(p.document_intensity) ??
    "medium";

  const volume = volMap[dv] ?? 0.45;

  return { tool, workflow, volume };
}

export function runPricingEngine(profile: ProspectProfile): PricingResult {
  const conf = confidenceFromProfile(profile);
  const { tool, workflow, volume } = aggregateDim(profile);
  const blend = tool * 0.4 + workflow * 0.35 + volume * 0.25;

  const onboarding = span(blend, 2500, 5000);
  const basePlatform = span(blend, 800, 1500);

  /** millions of input tokens / month proxy from volume + workflow */
  const tokenScale = 0.35 + volume * 0.45 + workflow * 0.35 + tool * 0.25;
  const millionTokensLow = 1.2 + tokenScale * 6;
  const millionTokensHigh = 2 + tokenScale * 10;
  const pricePerMillion = 2.8 + tool * 4.5 + workflow * 2;

  const aiLow = Math.round(millionTokensLow * pricePerMillion);
  const aiHigh = Math.round(millionTokensHigh * (pricePerMillion + 1.2));

  const storage = span(volume, 50, 150);

  const eventsPerMonthLow = 4 + Math.round(volume * 40 + workflow * 25);
  const eventsPerMonthHigh = 12 + Math.round(volume * 90 + workflow * 55);
  const eventFeeLow = 25 + Math.round(tool * 25);
  const eventFeeHigh = 45 + Math.round(tool * 30 + workflow * 10);

  const workflowEventsCostLow = eventsPerMonthLow * eventFeeLow;
  const workflowEventsCostHigh = eventsPerMonthHigh * eventFeeHigh;

  const monthlyLow =
    basePlatform.low + aiLow + storage.low + workflowEventsCostLow;
  const monthlyHigh =
    basePlatform.high + aiHigh + storage.high + workflowEventsCostHigh;

  const line_items = [
    {
      key: "onboarding",
      label: "Onboarding",
      explanation: "One-time scoping, environment setup, and handoff into production.",
      unit_label: "one-time",
      ...onboarding,
    },
    {
      key: "base_platform",
      label: "Base platform fee",
      explanation: "Infrastructure, hosting reliability, uptime, security, and oversight.",
      ...basePlatform,
      unit_label: "/month",
    },
    {
      key: "ai_processing",
      label: "AI processing (estimated)",
      explanation:
        "Metered token usage scaled to your deal flow, workflows, and document intensity.",
      low: aiLow,
      high: aiHigh,
      unit_label: "/month est.",
    },
    {
      key: "storage",
      label: "Storage tier",
      explanation: "Document retention and redundancy aligned to ingestion volume.",
      ...storage,
      unit_label: "/month",
    },
    {
      key: "workflow_events",
      label: "Workflow events",
      explanation:
        "Automated handoffs, reconciliations, and human-in-the-loop checkpoints priced per event.",
      low: workflowEventsCostLow,
      high: workflowEventsCostHigh,
      unit_label: "/month est.",
    },
  ];

  const dims = profile.engagement_size_classification;
  const dimensions_summary = [
    dims?.tool_size && `Tool scope: ${dims.tool_size}`,
    dims?.workflow_complexity && `Workflow shape: ${dims.workflow_complexity}`,
    (dims?.deal_volume || coerceBand(profile.deal_volume_estimate)) &&
      `Throughput: ${dims?.deal_volume ?? coerceBand(profile.deal_volume_estimate)}`,
  ]
    .filter(Boolean)
    .join(" · ");

  const fp = profile.firm_profile?.name ?? "your firm";
  const story = `Based on ${fp}'s intake, we anchored estimates on classified scope (${dimensions_summary || "mid-market defaults where details were inferred"}) and your described deal and document throughput. Monthly recurring reflects base platform stewardship plus metered cognition at an implied ${millionTokensLow.toFixed(1)}–${millionTokensHigh.toFixed(
    1,
  )}M tokens per month band and roughly ${eventsPerMonthLow}–${eventsPerMonthHigh} workflow events monthly. Confidence is ${conf} given how specific the transcript was.`;

  return {
    confidence: conf,
    line_items,
    monthly_low: monthlyLow,
    monthly_high: monthlyHigh,
    onboarding_low: onboarding.low,
    onboarding_high: onboarding.high,
    story,
    dimensions_summary:
      dimensions_summary || "Mixed signals — estimate uses conservative midpoint assumptions.",
  };
}
