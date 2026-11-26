import { clerkEnabled } from "@/lib/clerk-config";
import { NextResponse } from "next/server";
import { checkPassword, GATE_COOKIE, issueGateToken } from "@/lib/gate";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (clerkEnabled()) return NextResponse.json({ error: "请使用账号登录" }, { status: 404 });
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string"
    ? body.password.trim().replace(/[０-９]/g, (digit) =>
        String.fromCharCode(digit.charCodeAt(0) - 0xfee0),
      )
    : "";
  if (!password || !checkPassword(password)) {
    // Slow the obvious guessing a little without pretending to be a fortress.
    await new Promise((r) => setTimeout(r, 700));
    return NextResponse.json({ error: "密码不对" }, { status: 401 });
  }
  const { value, maxAge } = await issueGateToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(GATE_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
  return res;
}

export async function DELETE() {
  if (clerkEnabled()) return NextResponse.json({ error: "请使用账号登录" }, { status: 404 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(GATE_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
