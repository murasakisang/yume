import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { GATE_COOKIE, verifyGateToken } from "./gate";
import { db } from "./db";

import { clerkEnabled } from "./clerk-config";

// undefined means signed out. null identifies the legacy shared saves.
export async function saveOwner(): Promise<string | null | undefined> {
  if (clerkEnabled()) {
    const userId = (await auth()).userId;
    if (!userId) return undefined;
    claimLegacySaves(userId);
    return userId;
  }
  return await verifyGateToken((await cookies()).get(GATE_COOKIE)?.value) ? null : undefined;
}

/**
 * Saves created before accounts existed have no owner. Exactly one account may
 * inherit them: the one named in LEGACY_SAVE_OWNER (a Clerk user id or the
 * account's email). Without that variable nothing is claimed, so an early
 * visitor cannot pick up the owner's old playthroughs.
 */
function claimLegacySaves(owner: string) {
  const allowed = process.env.LEGACY_SAVE_OWNER?.trim().toLowerCase();
  if (!allowed) return;
  if (allowed !== owner.toLowerCase()) return;

  const database = db();
  const claimed = database.prepare("SELECT value FROM meta WHERE key = 'legacy_claimed'").get() as
    | { value: string }
    | undefined;
  if (claimed) return;
  database.exec("BEGIN IMMEDIATE");
  try {
    const again = database.prepare("SELECT value FROM meta WHERE key = 'legacy_claimed'").get();
    if (again) return;
    database.prepare("UPDATE sessions SET owner_id = ? WHERE owner_id IS NULL").run(owner);
    database
      .prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('legacy_claimed', ?)")
      .run(owner);
    database.exec("COMMIT");
  } finally {
    if (database.isTransaction) database.exec("ROLLBACK");
  }
}

export async function pageSaveOwner(): Promise<string | null> {
  const owner = await saveOwner();
  if (owner === undefined) redirect(clerkEnabled() ? "/sign-in" : "/login");
  return owner;
}
