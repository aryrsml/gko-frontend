import { type NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  PORTAL_SESSION_COOKIE,
  verifyPortalSession,
} from "@/lib/portal-session";

export async function middleware(request: NextRequest) {
  const token = request.cookies.get(PORTAL_SESSION_COOKIE)?.value;
  const session = token ? await verifyPortalSession(token) : null;
  const isProtected = request.nextUrl.pathname.startsWith("/laporan") ||
    request.nextUrl.pathname.startsWith("/cctv") ||
    request.nextUrl.pathname.startsWith("/upload-laporan");

  if (!session && isProtected) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set(
      "next",
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
    );
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
