import type { ProspectProfile } from "./types";

export function mergeProspectProfile(
  base: ProspectProfile,
  patch: Record<string, unknown>,
): ProspectProfile {
  const out: ProspectProfile = { ...base };

  if (typeof patch.firm_profile === "object" && patch.firm_profile) {
    out.firm_profile = {
      ...out.firm_profile,
      ...(patch.firm_profile as ProspectProfile["firm_profile"]),
    };
  }
  if (Array.isArray(patch.pain_points)) {
    out.pain_points = patch.pain_points as ProspectProfile["pain_points"];
  }
  if (Array.isArray(patch.workflow_targets)) {
    out.workflow_targets = patch.workflow_targets as ProspectProfile["workflow_targets"];
  }
  if (Array.isArray(patch.tech_stack)) {
    out.tech_stack = patch.tech_stack as string[];
  }
  if (typeof patch.deal_volume_estimate === "string") {
    out.deal_volume_estimate = patch.deal_volume_estimate;
  }
  if (typeof patch.document_intensity === "string") {
    out.document_intensity = patch.document_intensity;
  }
  if (typeof patch.engagement_size_classification === "object" && patch.engagement_size_classification) {
    out.engagement_size_classification = {
      ...out.engagement_size_classification,
      ...(patch.engagement_size_classification as NonNullable<
        ProspectProfile["engagement_size_classification"]
      >),
    };
  }
  if (typeof patch.pricing_inputs === "object" && patch.pricing_inputs) {
    out.pricing_inputs = {
      ...out.pricing_inputs,
      ...(patch.pricing_inputs as NonNullable<ProspectProfile["pricing_inputs"]>),
    };
  }
  if (typeof patch.contact === "object" && patch.contact) {
    out.contact = { ...out.contact, ...(patch.contact as NonNullable<ProspectProfile["contact"]>) };
  }

  return out;
}
