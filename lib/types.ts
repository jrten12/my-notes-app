/** Shared prospect/pricing shapes used across API, UI, and emails. */

export type ToolSize = "small" | "medium" | "full_stack";
export type WorkflowComplexity = "single" | "multi" | "operating_system";
export type DealVolumeBand = "light" | "medium" | "heavy";

export type ProspectProfile = {
  firm_profile?: {
    name?: string;
    headcount_estimate?: number;
    markets?: string[];
    asset_classes?: string[];
    role_focus?: string;
  };
  pain_points?: { title: string; detail?: string; severity?: number }[];
  workflow_targets?: { workflow: string; rationale?: string }[];
  tech_stack?: string[];
  deal_volume_estimate?: DealVolumeBand | string;
  document_intensity?: DealVolumeBand | string;
  engagement_size_classification?: {
    tool_size?: ToolSize;
    workflow_complexity?: WorkflowComplexity;
    deal_volume?: DealVolumeBand;
  };
  pricing_inputs?: {
    integrations?: string[];
    estimated_monthly_deals_processed?: number;
    lp_reporting_touchpoints?: number;
    underwriting_load?: "light" | "medium" | "heavy";
    notes?: string;
  };
  contact?: { email?: string; name?: string };
};

export type PricingConfidence = "low" | "medium" | "high";

export type PricingLineItem = {
  key: string;
  label: string;
  explanation: string;
  low: number;
  high: number;
  unit_label?: string;
};

export type PricingResult = {
  confidence: PricingConfidence;
  line_items: PricingLineItem[];
  monthly_low: number;
  monthly_high: number;
  onboarding_low: number;
  onboarding_high: number;
  story: string;
  dimensions_summary: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};
