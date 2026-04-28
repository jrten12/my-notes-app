"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function PartnerLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const res = await fetch("/api/partner/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoading(false);
    if (!res.ok) {
      setErr("Invalid password.");
      return;
    }
    router.replace("/dashboard");
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-16">
      <h1 className="font-serif text-2xl text-accent">Partner sign-in</h1>
      <p className="mt-2 text-sm text-muted">Password-protected console for intake review.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <label className="block text-sm text-muted">
          Password
          <input
            type="password"
            className="mt-1 w-full rounded-md border border-white/12 bg-surface-soft px-3 py-2 text-ink outline-none focus:border-accent/40"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        {err && <p className="text-sm text-red-300/90">{err}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md border border-accent/40 bg-accent/10 py-2 text-sm text-ink hover:bg-accent/20 disabled:opacity-50"
        >
          {loading ? "Signing in…" : "Continue"}
        </button>
      </form>
    </div>
  );
}
