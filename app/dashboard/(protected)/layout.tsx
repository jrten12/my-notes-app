import { verifyPartnerCookie } from "@/lib/auth-partner";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function ProtectedDashboardLayout({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  const token = store.get("partner_session")?.value;
  const secret = process.env.SESSION_SECRET ?? "";

  if (!verifyPartnerCookie(secret, token)) {
    redirect("/dashboard/login");
  }

  return (
    <>
      <header className="border-b border-white/10 bg-surface-soft">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <div className="font-serif text-lg text-accent">Partner console</div>
          <form action="/api/partner/logout" method="post">
            <button
              type="submit"
              className="rounded-md border border-white/15 px-3 py-1.5 text-sm text-muted transition hover:border-accent/50 hover:text-ink"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
    </>
  );
}
