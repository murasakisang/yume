import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  MessageRow,
  Mode,
  SessionRow,
  GameState,
} from "./types";

const DB_DIR = process.env.YUME_DATA_DIR ?? path.join(process.cwd(), "data");
const DB_PATH = process.env.YUME_DB ?? path.join(DB_DIR, "yume.db");

type Global = typeof globalThis & { __yumeDb?: DatabaseSync };

function open(): DatabaseSync {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 3000;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      story_slug TEXT NOT NULL,
      owner_id TEXT,
      mode TEXT NOT NULL,
      title TEXT NOT NULL,
      state_json TEXT NOT NULL,
      memory TEXT NOT NULL DEFAULT '',
      head_id TEXT,
      turn INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      parent_id TEXT,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      choices_json TEXT,
      state_json TEXT,
      created_at TEXT NOT NULL,
      seq INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id, seq);
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS free_usage (
      owner_id TEXT NOT NULL,
      day TEXT NOT NULL,
      kind TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (owner_id, day, kind)
    );
  `);
  db.exec("BEGIN IMMEDIATE");
  try {
    const columns = db.prepare("PRAGMA table_info(sessions)").all();
    if (!columns.some((column) => column.name === "owner_id")) {
      db.exec("ALTER TABLE sessions ADD COLUMN owner_id TEXT");
    }
    db.exec("CREATE INDEX IF NOT EXISTS idx_sessions_owner_updated ON sessions(owner_id, updated_at)");
    db.exec("COMMIT");
  } finally {
    if (db.isTransaction) db.exec("ROLLBACK");
  }
  return db;
}

export function db(): DatabaseSync {
  const g = globalThis as Global;
  if (!g.__yumeDb) g.__yumeDb = open();
  return g.__yumeDb;
}

export const now = () => new Date().toISOString();
export const newId = () => crypto.randomUUID();

export function createSession(input: {
  storySlug: string;
  owner: string | null;
  mode: Mode;
  title: string;
  state: GameState;
}): SessionRow {
  const id = newId();
  const ts = now();
  db()
    .prepare(
      `INSERT INTO sessions (id, story_slug, owner_id, mode, title, state_json, memory, head_id, turn, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, '', NULL, 0, ?, ?)`,
    )
    .run(id, input.storySlug, input.owner, input.mode, input.title, JSON.stringify(input.state), ts, ts);
  return getSession(id, input.owner)!;
}

export function getSession(id: string, owner: string | null): SessionRow | undefined {
  return db().prepare("SELECT * FROM sessions WHERE id = ? AND owner_id IS ?").get(id, owner) as
    | SessionRow
    | undefined;
}

export function listSessions(owner: string | null, storySlug?: string): SessionRow[] {
  const rows = storySlug
    ? db()
        .prepare("SELECT * FROM sessions WHERE owner_id IS ? AND story_slug = ? ORDER BY updated_at DESC")
        .all(owner, storySlug)
    : db().prepare("SELECT * FROM sessions WHERE owner_id IS ? ORDER BY updated_at DESC").all(owner);
  return rows as unknown as SessionRow[];
}

export function deleteSession(id: string, owner: string | null): boolean {
  return db().prepare("DELETE FROM sessions WHERE id = ? AND owner_id IS ?").run(id, owner).changes > 0;
}

export function touchSession(
  id: string,
  owner: string | null,
  patch: { head_id?: string | null; turn?: number; memory?: string; state_json?: string; title?: string },
) {
  const cur = getSession(id, owner);
  if (!cur) return;
  db()
    .prepare(
      `UPDATE sessions SET head_id=?, turn=?, memory=?, state_json=?, title=?, updated_at=? WHERE id=? AND owner_id IS ?`,
    )
    .run(
      patch.head_id !== undefined ? patch.head_id : cur.head_id,
      patch.turn !== undefined ? patch.turn : cur.turn,
      patch.memory !== undefined ? patch.memory : cur.memory,
      patch.state_json !== undefined ? patch.state_json : cur.state_json,
      patch.title !== undefined ? patch.title : cur.title,
      now(),
      id,
      owner,
    );
}

export function addMessage(input: {
  sessionId: string;
  parentId: string | null;
  role: "user" | "assistant";
  content: string;
  choices?: string[] | null;
  state?: GameState | null;
}): MessageRow {
  const id = newId();
  const seqRow = db()
    .prepare("SELECT COALESCE(MAX(seq), 0) + 1 AS s FROM messages WHERE session_id = ?")
    .get(input.sessionId) as { s: number };
  db()
    .prepare(
      `INSERT INTO messages (id, session_id, parent_id, role, content, choices_json, state_json, created_at, seq)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.sessionId,
      input.parentId,
      input.role,
      input.content,
      input.choices ? JSON.stringify(input.choices) : null,
      input.state ? JSON.stringify(input.state) : null,
      now(),
      seqRow.s,
    );
  return db().prepare("SELECT * FROM messages WHERE id = ?").get(id) as MessageRow;
}

/** Walk the parent chain from head to root, oldest first. */
export function history(sessionId: string, headId: string | null, limit = Infinity): MessageRow[] {
  const out: MessageRow[] = [];
  let cursor = headId;
  const byId = db().prepare("SELECT * FROM messages WHERE id = ? AND session_id = ?");
  const guard = new Set<string>();
  while (cursor && out.length < limit && !guard.has(cursor)) {
    guard.add(cursor);
    const row = byId.get(cursor, sessionId) as MessageRow | undefined;
    if (!row) break;
    out.push(row);
    cursor = row.parent_id;
  }
  return out.reverse();
}

export function deleteMessagesAfter(sessionId: string, keepSeq: number) {
  db()
    .prepare("DELETE FROM messages WHERE session_id = ? AND seq > ?")
    .run(sessionId, keepSeq);
}
