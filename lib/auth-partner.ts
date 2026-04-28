import { createHmac, timingSafeEqual } from "crypto";

function b64(json: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(json), "utf8").toString("base64url");
}

export function mintPartnerCookie(secret: string, password: string): string | null {
  if (!secret || secret.length < 16) return null;
  if (!process.env.PARTNER_PASSWORD) return null;
  if (password !== process.env.PARTNER_PASSWORD) return null;

  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const payload = b64({ sub: "partner", exp });
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyPartnerCookie(secret: string, token: string | undefined): boolean {
  if (!secret || !token) return false;
  const dot = token.indexOf(".");
  if (dot < 1) return false;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  try {
    if (expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
      return false;
    }
  } catch {
    return false;
  }
  const json = Buffer.from(payload, "base64url").toString("utf8");
  try {
    const data = JSON.parse(json) as { exp?: number; sub?: string };
    if (data.sub !== "partner" || typeof data.exp !== "number") return false;
    if (data.exp < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}
