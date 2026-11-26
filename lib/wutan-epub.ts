import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import type { GameState } from "./types";

export const WUTAN_EPUB_OPENING = "epub:1:1";

let source: DatabaseSync | undefined;

const chapterAnchors = [1, 9, 111, 199, 300, 332, 387, 586, 690, 1154, 1227, 1451, 1628, 1643, 1645];
const chineseChapters = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三", "十四"];

export function wutanReferenceCursor(state: GameState): string {
  if (state.sourceCursor) return state.sourceCursor;
  if (state.scene?.startsWith("epub:")) return state.scene;
  const chapter = state.chapter?.match(/^第(.+?)章/)?.[1];
  const index = state.chapter?.startsWith("尾声") ? 14 : chineseChapters.indexOf(chapter ?? "");
  return `epub:${chapterAnchors[index] ?? 1}:1`;
}

export function wutanReference(cursor: string): { title: string; text: string; next: string | null } | undefined {
  const key = /^epub:(\d{1,4}):(\d{1,3})$/.exec(cursor);
  if (!key) return;
  const chapter = Number(key[1]);
  const part = Number(key[2]);
  const filename = path.join(process.env.YUME_DATA_DIR ?? path.join(process.cwd(), "data"), "wutan-epub.db");
  source ??= new DatabaseSync(filename, { readOnly: true });
  const row = source.prepare(`
    SELECT c.title, c.parts, p.text
    FROM passages p JOIN chapters c ON c.number = p.chapter
    WHERE p.chapter = ? AND p.part = ?
  `).get(chapter, part) as { title: string; parts: number; text: string } | undefined;
  if (!row) return;
  const next = part < row.parts ? `epub:${chapter}:${part + 1}`
    : source.prepare("SELECT 1 FROM chapters WHERE number = ?").get(chapter + 1)
      ? `epub:${chapter + 1}:1` : null;
  return { title: row.title, text: row.text, next };
}
