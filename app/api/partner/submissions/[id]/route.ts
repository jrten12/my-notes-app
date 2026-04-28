import { verifyPartnerCookie } from "@/lib/auth-partner";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const patchSchema = z.object({
  partnerStatus: z.enum(["new", "contacted", "converted"]).optional(),
  partnerNotes: z.string().optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const store = await cookies();
  const token = store.get("partner_session")?.value;
  if (!verifyPartnerCookie(process.env.SESSION_SECRET ?? "", token)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const { id } = await ctx.params;
  const json = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  await prisma.intakeSession.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ ok: true });
}
