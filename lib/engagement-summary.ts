import type { PricingResult, ProspectProfile } from "./types";

/** Draft proposal foundation — firm voice narrative (template + profile hooks). */

export function buildEngagementSummary(profile: ProspectProfile, pricing: PricingResult): string {
  const fp = profile.firm_profile;
  const leadPain = profile.pain_points?.[0];
  const w1 = profile.workflow_targets?.[0]?.workflow;
  const w2 = profile.workflow_targets?.[1]?.workflow;

  const paras: string[] = [];

  paras.push(
    `${fp?.name ?? "Your team"} is navigating constraints common to disciplined CRE desks: underwriting cadence tightening while institutional reporting consumes partner time.`,
  );

  paras.push(
    `${
      leadPain
        ? `The sharpest friction we surfaced is "${leadPain.title}"${leadPain.detail ? ` — specifically ${leadPain.detail}` : ""}.`
        : "Throughput and repeatable LP communications emerged as intertwined constraints worthy of metering and guardrails rather than brute force labor."
    }`,
  );

  paras.push(
    `${pricing.dimensions_summary}. We anchor recurring stewardship around $${pricing.monthly_low.toLocaleString()}–$${pricing.monthly_high.toLocaleString()} monthly, with onboarding in the $${pricing.onboarding_low.toLocaleString()}–$${pricing.onboarding_high.toLocaleString()} band depending on integration depth.`,
  );

  paras.push(
    `First ninety days prioritize ${w1 ?? "your primary underwriting throughput path"}` +
      (w2 ? ` before layering tighter workflow events around ${w2}.` : ". ") +
      `Confidence in this sizing is ${pricing.confidence}: ${pricing.story}`,
  );

  return paras.join("\n\n");
}
