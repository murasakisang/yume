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

/**
 * Next turns `NextResponse.next()` into an internal proxy request back to the
 * server's own listen address (`localhost:3000`), so those requests arrive with
 * an internal forwarded host. They must not be bounced to the public origin or
 * the handshake/rewrite loop never ends.
 */
const INTERNAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);

function isInternalHost(host: string): boolean {
  const hostname = host.replace(/^\[/, "").replace(/\]:\d+$/, "").replace(/:\d+$/, "").replace(/\]$/, "");
  return INTERNAL_HOSTNAMES.has(hostname.toLowerCase());
}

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
  // Build the redirect ourselves: Clerk derives it from the request URL, which
  // behind the proxy is the internal http://localhost:3000 origin.
  const signIn = new URL("/sign-in", clerkOrigin);
  signIn.searchParams.set("redirect_url", new URL(pathname + search, clerkOrigin).href);
  return NextResponse.redirect(signIn);
}, {
  authorizedParties: clerkOrigins(),
  jwtKey: process.env.CLERK_JWT_KEY,
  signInUrl: "/sign-in",
  signUpUrl: "/sign-up",
}) : undefined;

export default async function proxy(request: NextRequest, event: Parameters<NonNullable<typeof accountProxy>>[1]) {
  if (!accountProxy) return legacyProxy(request);
  // Behind Caddy the public request reaches us over http://localhost:3000, so
  // compare the forwarded host header rather than nextUrl.origin.
  const host = (
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.host
  ).split(",")[0].trim();
  if (!isInternalHost(host) && !clerkOrigins().some((allowed) => new URL(allowed).host === host)) {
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
