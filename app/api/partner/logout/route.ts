import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const store = await cookies();
  store.delete("partner_session");
  const origin = new URL(req.url).origin;
  return NextResponse.redirect(`${origin}/dashboard/login`);
}
