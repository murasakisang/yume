import { db } from "./db";

/** UTC day bucket, so a quota cannot be reset by changing the clock's zone. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function limitFor(kind: "story" | "state"): number {
  const raw = Number(process.env.FREE_DAILY_TURNS ?? 0);
  const base = Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 60;
  // A turn spends one story call and one state call; keep them on one budget.
  return kind === "story" ? base : base * 2;
}

export function quotaLeft(owner: string, kind: "story" | "state"): number {
  const row = db()
    .prepare("SELECT used FROM free_usage WHERE owner_id = ? AND day = ? AND kind = ?")
    .get(owner, today(), kind) as { used: number } | undefined;
  return Math.max(0, limitFor(kind) - (row?.used ?? 0));
}

/** Reserve one call. Returns the remaining allowance, or 0 when exhausted. */
export function takeQuota(owner: string, kind: "story" | "state"): number {
  const limit = limitFor(kind);
  db()
    .prepare(
      `INSERT INTO free_usage (owner_id, day, kind, used) VALUES (?, ?, ?, 1)
       ON CONFLICT(owner_id, day, kind) DO UPDATE SET used = used + 1
       WHERE used < ?`,
    )
    .run(owner, today(), kind, limit);
  return quotaLeft(owner, kind);
}
