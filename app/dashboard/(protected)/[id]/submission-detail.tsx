"use client";

import { useState } from "react";

type Row = {
  id: string;
  createdAt: string;
  updatedAt: string;
  messages: string;
  profile: string;
  exchangeCount: number;
  status: string;
  firmName: string | null;
  prospectEmail: string | null;
  pricing: string | null;
  summary: string | null;
  partnerNotes: string | null;
  partnerStatus: string;
};

export function SubmissionDetail({ row }: { row: Row }) {
  const [status, setStatus] = useState(row.partnerStatus);
  const [notes, setNotes] = useState(row.partnerNotes ?? "");
  const [saving, setSaving] = useState(false);

  let messages: { role: string; content: string }[] = [];
  let profile: unknown = {};
  let pricing: unknown = null;
  try {
    messages = JSON.parse(row.messages || "[]") as typeof messages;
  } catch {
    messages = [];
  }
  try {
    profile = JSON.parse(row.profile || "{}");
  } catch {
    profile = {};
  }
  if (row.pricing) {
    try {
      pricing = JSON.parse(row.pricing);
    } catch {
      pricing = null;
    }
  }

  async function save() {
    setSaving(true);
    await fetch(`/api/partner/submissions/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partnerStatus: status, partnerNotes: notes }),
    }).finally(() => setSaving(false));
  }

  return (
    <div className="space-y-8 print:max-w-none">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-ink">{row.firmName ?? "Unnamed firm"}</h1>
          <p className="mt-1 text-sm text-muted">
            {new Date(row.createdAt).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}
          </p>
        </div>
        <button
          type="button"
          className="rounded-md border border-white/15 px-3 py-2 text-sm text-muted hover:border-accent/40 hover:text-ink print:hidden"
          onClick={() => window.print()}
        >
          Export / print PDF
        </button>
      </div>

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-accent">Partner actions</h2>
        <div className="flex flex-wrap gap-3">
          <label className="text-sm text-muted">
            Status
            <select
              className="ml-2 rounded-md border border-white/15 bg-surface px-2 py-1 text-ink"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="new">new</option>
              <option value="contacted">contacted</option>
              <option value="converted">converted</option>
            </select>
          </label>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-md border border-accent/50 bg-accent/10 px-3 py-1.5 text-sm text-ink hover:bg-accent/20 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
        <textarea
          className="w-full rounded-md border border-white/10 bg-surface-soft p-3 text-sm text-ink outline-none focus:border-accent/40"
          rows={4}
          placeholder="Internal notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl text-accent">Conversation</h2>
        <div className="space-y-3 rounded-lg border border-white/10 bg-elevated/40 p-4 text-sm leading-relaxed text-ink/90">
          {messages.map((m, i) => (
            <div key={i} className={m.role === "assistant" ? "text-ink" : "text-muted"}>
              <span className="font-medium text-accent">{m.role === "assistant" ? "Analyst" : "Prospect"}:</span>{" "}
              {m.content}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl text-accent">Structured profile</h2>
        <pre className="overflow-x-auto rounded-lg border border-white/10 bg-surface p-4 text-xs text-muted">
          {JSON.stringify(profile, null, 2)}
        </pre>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl text-accent">Pricing engine output</h2>
        <pre className="overflow-x-auto rounded-lg border border-white/10 bg-surface p-4 text-xs text-muted">
          {JSON.stringify(pricing, null, 2)}
        </pre>
      </section>

      {row.summary && (
        <section className="space-y-2">
          <h2 className="font-serif text-xl text-accent">Draft engagement summary</h2>
          <div className="whitespace-pre-wrap rounded-lg border border-white/10 bg-elevated/30 p-4 font-serif text-[15px] leading-relaxed text-ink/95">
            {row.summary}
          </div>
        </section>
      )}
    </div>
  );
}
