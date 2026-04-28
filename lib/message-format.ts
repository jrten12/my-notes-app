import type { ProspectProfile } from "./types";

export type StoredMessage = { role: "user" | "assistant"; content: string };

export function sanitizeUserInbound(raw: string): string {
  if (raw === "__INTAKE_BOOTSTRAP__") {
    return "The prospect opened the intake. Open warmly and ask where they anchor their underwriting and investor reporting workflows today.";
  }
  return raw.trim();
}

export function parseProspectEmail(profile: ProspectProfile): string | undefined {
  const e = profile.contact?.email?.trim();
  return e || undefined;
}

export function parseFirmName(profile: ProspectProfile): string | undefined {
  return profile.firm_profile?.name?.trim();
}
