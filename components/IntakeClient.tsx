"use client";

import type { PricingResult, ProspectProfile } from "@/lib/types";
import { useEffect, useMemo, useState } from "react";
import { PricingBreakdown } from "./PricingBreakdown";

type Phase = "loading" | "discovery" | "review" | "done";

export function IntakeClient() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [latestQuestion, setLatestQuestion] = useState("");
  const [exchangeCount, setExchangeCount] = useState(0);
  const [input, setInput] = useState("");
  const [profile, setProfile] = useState<ProspectProfile>({});
  const [pricing, setPricing] = useState<PricingResult | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pivotNonce, setPivotNonce] = useState(0);
  const [corrections, setCorrections] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        const s = await fetch("/api/session", { method: "POST" });
        if (!s.ok) throw new Error("Could not begin session.");
        const { sessionId: id } = (await s.json()) as { sessionId: string };
        if (cancelled) return;
        setSessionId(id);
        /** Opening exchange */
        setBusy(true);
        const chat = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: id, message: "__INTAKE_BOOTSTRAP__" }),
        });
        const data = await chat.json().catch(() => ({}));
        if (!chat.ok) throw new Error(data.error ?? "Model unavailable.");
        setLatestQuestion(data.assistantMessage ?? "");
        setProfile((data.profile as ProspectProfile) ?? {});
        setExchangeCount(data.exchangeCount ?? 0);
        setPivotNonce((n) => n + 1);
        setPhase("discovery");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unexpected error.");
        setPhase("discovery");
      } finally {
        setBusy(false);
      }
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  const dots = useMemo(() => {
    const total = 18;
    const filled = Math.min(total, exchangeCount);
    return Array.from({ length: total }, (_, i) => i < filled);
  }, [exchangeCount]);

  async function sendUser() {
    if (!sessionId || !input.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: input.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Conversation failed.");

      setLatestQuestion(data.assistantMessage ?? "");
      setProfile((data.profile as ProspectProfile) ?? {});
      setExchangeCount(data.exchangeCount ?? 0);
      setInput("");
      setPivotNonce((n) => n + 1);

      if (data.phase === "synthesis_optional") {
        setPhase("review");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unexpected error.");
    } finally {
      setBusy(false);
    }
  }

  async function submitFinal() {
    if (!sessionId || busy) return;
    setBusy(true);
    setError(null);

    try {
      const trimmed = corrections.trim();
      const mergedNote =
        profile.pricing_inputs?.notes ??
        "";

      const pricing_inputs = {
        ...(profile.pricing_inputs ?? {}),
        notes:
          trimmed.length > 0
            ? [mergedNote, `Prospect confirmations / edits: ${trimmed}`].filter(Boolean).join("\n—\n")
            : mergedNote,
      };

      const patch: ProspectProfile =
        trimmed.length > 0
          ? {
              ...profile,
              pricing_inputs,
            }
          : profile;

      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          profileOverride:
            trimmed.length > 0
              ? patch
              : undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Submission failed.");

      setPricing(data.pricing as PricingResult);
      setSummary(typeof data.summary === "string" ? data.summary : null);
      setPhase("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unexpected error.");
    } finally {
      setBusy(false);
    }
  }

  function enterReviewEarly() {
    setPhase("review");
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-5 py-14">
      <header className="mb-10 border-b border-white/10 pb-6">
        <p className="text-xs uppercase tracking-[0.2em] text-accent">Concierge intake</p>
        <h1 className="mt-2 font-serif text-3xl text-ink">Discovery under calm light</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          This is modeled as a disciplined analyst dialogue — not marketing copy, not a brittle form. Speak naturally; pivot if the center of gravity shifts.
        </p>
      </header>

      {phase === "loading" && (
        <div className="rounded-lg border border-white/10 bg-elevated/40 px-6 py-10 text-sm text-muted">
          Establishing encrypted session…
        </div>
      )}

      {phase !== "loading" && phase !== "done" && (
        <>
          <div className="mb-6 flex items-center justify-between gap-4">
            <div className="flex gap-1.5 opacity-85" aria-hidden>
              {dots.map((on, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 w-1.5 rounded-full ${on ? "bg-accent" : "bg-white/10"}`}
                />
              ))}
            </div>
            {phase === "discovery" && (
              <button
                type="button"
                onClick={enterReviewEarly}
                className="text-xs uppercase tracking-[0.18em] text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Move to recap
              </button>
            )}
          </div>

          <div className="min-h-[40vh]" key={`${pivotNonce}-focus`}>
            <div className={`fade-pivot rounded-xl border border-white/10 bg-elevated/60 px-8 py-10`}>
              <p className="font-serif text-[22px] leading-relaxed text-ink md:text-[24px]">
                {busy && latestQuestion === "" ? "Listening…" : latestQuestion || "Brief pause — compose your reply."}
              </p>
            </div>
          </div>

          {phase === "discovery" && (
            <>
              <div className="mt-10 space-y-3">
                <textarea
                  className="w-full resize-none rounded-xl border border-white/12 bg-transparent px-4 py-3 text-[15px] leading-relaxed text-ink outline-none transition focus:border-accent/40 md:min-h-[120px]"
                  rows={4}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Answer in prose — jargon welcome."
                  disabled={busy}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      void sendUser();
                    }
                  }}
                />
                <div className="flex items-center justify-between gap-4 text-[11px] text-muted">
                  <span>⌘/Ctrl + Enter to send.</span>
                  <button
                    type="button"
                    onClick={() => void sendUser()}
                    disabled={busy || !input.trim()}
                    className="rounded-full border border-accent/40 px-6 py-2 text-xs uppercase tracking-[0.22em] text-ink hover:bg-accent/15 disabled:opacity-35"
                  >
                    Respond
                  </button>
                </div>
              </div>
            </>
          )}

          {phase === "review" && (
            <section className="mt-14 space-y-6 border-t border-white/10 pt-10">
              <div>
                <h2 className="font-serif text-xl text-accent">Structured recap — confirm fidelity</h2>
                <p className="mt-2 text-sm text-muted">
                  We mirror what we absorbed. Add clarifications beneath; they tighten pricing fidelity.
                </p>
              </div>

              <div className="grid gap-3 rounded-xl border border-white/10 bg-surface-soft/90 p-5 text-sm text-ink md:grid-cols-2">
                <div className="md:col-span-2 border-b border-white/8 pb-3 font-medium text-accent">Firm</div>
                <div>Firm label</div>
                <div className="font-serif text-lg">{profile.firm_profile?.name ?? "—"}</div>
                <div>Headcount (est.)</div>
                <div>{profile.firm_profile?.headcount_estimate ?? "—"}</div>
                <div className="md:col-span-2 border-b border-white/8 pb-3 pt-2 font-medium text-accent">Pain (rank implied)</div>
                <ul className="md:col-span-2 space-y-2 leading-relaxed">
                  {(profile.pain_points ?? []).length === 0 && <li className="text-muted">Inferring deeper — clarify if sparse.</li>}
                  {(profile.pain_points ?? []).map((p, i) => (
                    <li key={i}>
                      <strong>{p.title}</strong>
                      {p.detail ? `: ${p.detail}` : ""}
                    </li>
                  ))}
                </ul>
              </div>

              <textarea
                className="w-full rounded-xl border border-white/12 bg-transparent px-4 py-3 text-sm text-ink outline-none transition focus:border-accent/40 md:min-h-[120px]"
                rows={4}
                value={corrections}
                onChange={(e) => setCorrections(e.target.value)}
                placeholder="Corrections, missing facts, sharper numbers — underwriting hours, LP count, tooling names…"
              />

              <button
                type="button"
                onClick={() => void submitFinal()}
                disabled={busy}
                className="w-full rounded-full border border-accent/40 px-8 py-3 text-sm uppercase tracking-[0.24em] text-ink hover:bg-accent/12 disabled:opacity-40"
              >
                Submit & retrieve estimate
              </button>
            </section>
          )}

          {error && (
            <p role="alert" className="mt-6 rounded-md border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
              {error}
            </p>
          )}
        </>
      )}

      {phase === "done" && pricing && summary && (
        <section className="space-y-10">
          <div>
            <h2 className="font-serif text-3xl text-ink">Your transparent estimate</h2>
            <p className="mt-2 text-sm text-muted">
              Receipt emailed if we captured contact. Partners refine within twenty-four hours.
            </p>
          </div>

          <PricingBreakdown pricing={pricing} />

          <article className="space-y-4 rounded-xl border border-white/12 bg-surface-soft/80 p-6">
            <h3 className="font-serif text-2xl text-accent">Draft engagement backbone</h3>
            <div className="whitespace-pre-wrap font-serif text-[15px] leading-relaxed text-ink/95">{summary}</div>
          </article>
        </section>
      )}
    </div>
  );
}
