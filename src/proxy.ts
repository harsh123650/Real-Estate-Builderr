import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // Redirect authenticated users away from auth pages to their respective home
  if (pathname === "/login" || pathname === "/register") {
    if (session) {
      const target =
        session.role === "BUILDER" ? "/builder/dashboard" : "/buyer/projects";
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  // Strictly protect all /builder routes for BUILDER role only
  if (pathname.startsWith("/builder")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== "BUILDER") {
      return NextResponse.redirect(new URL("/buyer/projects?denied=builder", request.url));
    }
    return NextResponse.next();
  }

  // Protect buyer-only personal routes (/buyer/my-holds, /buyer/profile)
  if (pathname.startsWith("/buyer/my-holds") || pathname.startsWith("/buyer/profile")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== "BUYER") {
      return NextResponse.redirect(new URL("/builder/dashboard", request.url));
    }
    return NextResponse.next();
  }

  // Require authentication for /buyer/projects too so role-based routing stays consistent
  if (pathname.startsWith("/buyer")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/register", "/builder/:path*", "/buyer/:path*"],
};
