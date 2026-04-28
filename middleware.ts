import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/dashboard/login")) {
    return NextResponse.next();
  }
  if (pathname.startsWith("/dashboard")) {
    const c = req.cookies.get("partner_session")?.value;
    if (!c) {
      return NextResponse.redirect(new URL("/dashboard/login", req.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*"],
};
