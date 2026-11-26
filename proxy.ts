import { clerkMiddleware } from "@clerk/nextjs/server";
import { clerkEnabled, clerkOrigin, clerkOrigins } from "@/lib/clerk-config";
import { NextResponse, type NextRequest } from "next/server";
import { GATE_COOKIE, verifyGateToken } from "@/lib/gate";

/** Pages and assets that must stay reachable before signing in. */
const OPEN = [
  "/login",
  "/api/login",
  "/_next",
  "/fonts",
  "/favicon.ico",
  "/icon.svg",
  "/robots.txt",
];

async function legacyProxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (OPEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }

  if (await verifyGateToken(request.cookies.get(GATE_COOKIE)?.value)) {
    return NextResponse.next();
  }

  // API callers get a clean status; page visitors get the form back.
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  const target = `${pathname}${search}`;
  if (target && target !== "/") url.searchParams.set("next", target);
  return NextResponse.redirect(url);
}

const accountProxy = clerkEnabled() ? clerkMiddleware(async (auth, request) => {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/api/login") {
    return NextResponse.json({ error: "请使用账号登录" }, { status: 404 });
  }
  if (["/sign-in", "/sign-up"].some((route) => pathname === route || pathname.startsWith(`${route}/`)) ||
      ["/favicon.ico", "/icon.svg", "/robots.txt"].includes(pathname)) {
    return NextResponse.next();
  }
  const session = await auth();
  if (session.userId) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  return session.redirectToSignIn({ returnBackUrl: new URL(pathname + search, clerkOrigin).href });
}, {
  authorizedParties: clerkOrigins(),
  jwtKey: process.env.CLERK_JWT_KEY,
  signInUrl: "/sign-in",
  signUpUrl: "/sign-up",
}) : undefined;

export default async function proxy(request: NextRequest, event: Parameters<NonNullable<typeof accountProxy>>[1]) {
  if (!accountProxy) return legacyProxy(request);
  // Behind Caddy the request reaches us over http://localhost:3000, so compare
  // the forwarded host header rather than nextUrl.origin.
  const host = (
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.host
  ).split(",")[0].trim();
  if (!clerkOrigins().some((allowed) => new URL(allowed).host === host)) {
    const target = new URL(clerkOrigin);
    target.pathname = request.nextUrl.pathname;
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target);
  }
  return accountProxy(request, event);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|fonts/).*)"],
};
