import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

function pickMonthly(pricingJson: string | null): string {
  if (!pricingJson) return "—";
  try {
    const p = JSON.parse(pricingJson) as { monthly_low?: number; monthly_high?: number };
    if (typeof p.monthly_low === "number" && typeof p.monthly_high === "number") {
      return `$${p.monthly_low.toLocaleString()}–${p.monthly_high.toLocaleString()}`;
    }
  } catch {
    /* ignore */
  }
  return "—";
}

export default async function PartnerHome() {
  const rows = await prisma.intakeSession.findMany({
    orderBy: { createdAt: "desc" },
    take: 80,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl text-ink">Intake submissions</h1>
        <p className="mt-1 text-sm text-muted">Reverse chronological. Open a row for transcript, JSON, and pricing.</p>
      </div>

      <div className="grid gap-3">
        {rows.map((r) => {
          let profile: { pain_points?: { title?: string }[] } = {};
          try {
            profile = JSON.parse(r.profile || "{}") as typeof profile;
          } catch {
            profile = {};
          }
          const topPain = profile.pain_points?.[0]?.title ?? "—";
          let tool = "—";
          try {
            const esc = JSON.parse(r.profile || "{}") as {
              engagement_size_classification?: { tool_size?: string };
            };
            tool = esc.engagement_size_classification?.tool_size ?? tool;
          } catch {
            /* ignore */
          }

          return (
            <Link
              key={r.id}
              href={`/dashboard/${r.id}`}
              className="block rounded-lg border border-white/10 bg-elevated/60 px-4 py-3 transition hover:border-accent/35"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="font-serif text-lg text-ink">{r.firmName ?? "Unnamed firm"}</div>
                <div className="text-xs text-muted">
                  {new Date(r.createdAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-[13px] text-muted">
                <span>Scope: {tool}</span>
                <span>Est. monthly: {pickMonthly(r.pricing)}</span>
                <span>Status: {r.partnerStatus}</span>
              </div>
              <div className="mt-1 text-sm text-ink/90">Top pain: {topPain}</div>
            </Link>
          );
        })}
        {rows.length === 0 && <p className="text-sm text-muted">No submissions yet.</p>}
      </div>
    </div>
  );
}
