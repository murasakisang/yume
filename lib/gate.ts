/**
 * A tiny signed-cookie gate that stands in until real accounts (Clerk) land.
 * The cookie carries an expiry and an HMAC over it, so it cannot be forged
 * without APP_SECRET, and it needs no server-side session table.
 */

export const GATE_COOKIE = "yume_gate";
const TTL_SECONDS = 30 * 24 * 60 * 60;

const enc = new TextEncoder();

function secret(): string {
  return process.env.APP_SECRET ?? "dev-only-secret-change-me";
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmac(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return toHex(sig);
}

export async function issueGateToken(): Promise<{ value: string; maxAge: number }> {
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const payload = String(exp);
  const value = `${payload}.${await hmac(payload)}`;
  return { value, maxAge: TTL_SECONDS };
}

export async function verifyGateToken(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return false;
  const exp = Number(payload);
  if (!Number.isFinite(exp) || exp * 1000 < Date.now()) return false;
  const expected = await hmac(payload);
  if (expected.length !== sig.length) return false;
  // Constant-time compare on the hex signature.
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  }
  return diff === 0;
}

export function checkPassword(input: string): boolean {
  const expected = process.env.APP_PASSWORD ?? "";
  if (!expected) return false;
  const a = enc.encode(input);
  const b = enc.encode(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
