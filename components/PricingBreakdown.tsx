"use client";

import type { PricingResult } from "@/lib/types";

export function PricingBreakdown({ pricing }: { pricing: PricingResult }) {
  return (
    <div className="space-y-6 rounded-xl border border-white/12 bg-surface-soft/80 p-6">
      <div>
        <h2 className="font-serif text-2xl text-accent">Transparent breakdown</h2>
        <p className="mt-2 text-sm text-muted">
          Estimates anchored on tool scope and throughput; partners refine before contracting.
        </p>
      </div>

      <dl className="space-y-4">
        {pricing.line_items.map((li) => (
          <div
            key={li.key}
            className="grid gap-1 border-b border-white/8 pb-4 last:border-0 last:pb-0 md:grid-cols-[220px_minmax(0,1fr)_auto]"
          >
            <dt className="font-medium text-ink">{li.label}</dt>
            <dd className="text-sm leading-relaxed text-muted md:col-span-1">{li.explanation}</dd>
            <dd className="font-serif text-[15px] text-ink md:text-right">
              ${li.low.toLocaleString()}
              {" – "}${li.high.toLocaleString()}
              {li.unit_label ? <span className="text-muted"> {li.unit_label}</span> : null}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-baseline gap-3 rounded-lg border border-accent/35 bg-accent/5 px-4 py-4">
        <div className="font-serif text-lg text-accent">Total estimated monthly stewardship</div>
        <div className="font-serif text-2xl text-ink">
          ${pricing.monthly_low.toLocaleString()}–${pricing.monthly_high.toLocaleString()}
          <span className="text-sm text-muted"> / month band</span>
        </div>
        <div className="w-full text-sm text-muted">Confidence: {pricing.confidence}</div>
      </div>

      <div className="rounded-lg border border-white/10 bg-elevated/40 p-4 text-sm leading-relaxed text-muted">
        Onboarding expectation: ${pricing.onboarding_low.toLocaleString()}–${pricing.onboarding_high.toLocaleString()} depending on scope depth and integration surfaces.
      </div>
    </div>
  );
}
