import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST() {
  const s = await prisma.intakeSession.create({
    data: {},
  });

  return NextResponse.json({
    sessionId: s.id,
  });
}
