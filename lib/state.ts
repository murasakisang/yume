import { EMPTY_STATE, type GameState, type TurnPayload } from "./types";

const clamp = (n: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, Number.isFinite(n) ? Math.round(n) : 0));

const str = (v: unknown, max = 80): string =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

const strList = (v: unknown, maxItems = 8, maxLen = 40): string[] =>
  Array.isArray(v)
    ? v
        .filter((x): x is string => typeof x === "string")
        .map((x) => x.trim().slice(0, maxLen))
        .filter(Boolean)
        .slice(-maxItems)
    : [];

/**
 * Merge an untrusted model patch into the canonical state.
 * The model proposes; this function decides. Numbers are clamped, shapes are
 * enforced, lists are de-duplicated and trimmed. Anything malformed is dropped
 * rather than trusted.
 */
export function mergeState(base: GameState, patch: unknown): GameState {
  const next: GameState = {
    ...EMPTY_STATE,
    ...base,
    stats: [...(base.stats ?? [])],
    affinity: [...(base.affinity ?? [])],
    inventory: [...(base.inventory ?? [])],
    flags: [...(base.flags ?? [])],
    log: [...(base.log ?? [])],
  };
  if (!patch || typeof patch !== "object") return next;
  const p = patch as Partial<GameState> & Record<string, unknown>;

  if (typeof p.time === "string" && p.time.trim()) next.time = str(p.time, 40);
  if (typeof p.place === "string" && p.place.trim()) next.place = str(p.place, 40);

  if (Array.isArray(p.stats)) {
    for (const raw of p.stats as unknown[]) {
      if (!raw || typeof raw !== "object") continue;
      const s = raw as { label?: unknown; value?: unknown; max?: unknown };
      const label = str(s.label, 16);
      if (!label) continue;
      const existing = next.stats.find((x) => x.label === label);
      const max = typeof s.max === "number" ? clamp(s.max, 1, 9999) : existing?.max ?? 100;
      const value =
        typeof s.value === "number" ? clamp(s.value, -9999, max) : existing?.value ?? max;
      if (existing) {
        existing.value = value;
        existing.max = max;
      } else {
        next.stats.push({ label, value, max });
      }
    }
    next.stats = next.stats.slice(0, 6);
  }

  if (Array.isArray(p.affinity)) {
    for (const raw of p.affinity as unknown[]) {
      if (!raw || typeof raw !== "object") continue;
      const a = raw as { name?: unknown; value?: unknown };
      const name = str(a.name, 20);
      if (!name) continue;
      const existing = next.affinity.find((x) => x.name === name);
      const value = typeof a.value === "number" ? clamp(a.value, -100, 100) : existing?.value ?? 0;
      if (existing) existing.value = value;
      else next.affinity.push({ name, value });
    }
    next.affinity = next.affinity.slice(0, 8);
  }

  if (Array.isArray(p.inventory)) {
    const merged = [...next.inventory, ...strList(p.inventory, 12)];
    next.inventory = Array.from(new Set(merged)).slice(-12);
  }

  if (Array.isArray(p.flags)) {
    next.flags = Array.from(new Set([...next.flags, ...strList(p.flags, 20)])).slice(-20);
  }

  if (Array.isArray(p.log)) {
    next.log = [...next.log, ...strList(p.log, 4, 80)].slice(-8);
  }

  return next;
}

/** Parse the model's JSON reply leniently: strip fences, take the first object. */
export function parseTurnPayload(text: string): { state: unknown; choices: string[]; advanceSource?: boolean; ending?: string } {
  const cleaned = text
    .replace(/^\uFEFF/, "")
    .replace(/```(?:json)?/gi, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return { state: {}, choices: [] };
  try {
    const obj = JSON.parse(cleaned.slice(start, end + 1)) as TurnPayload & {
      advanceSource?: boolean;
      ending?: string | null;
    };
    return {
      state: obj.state ?? {},
      choices: strList(obj.choices, 3, 60),
      advanceSource: obj.advanceSource === true,
      ending: str(obj.ending, 60) || undefined,
    };
  } catch {
    return { state: {}, choices: [] };
  }
}

export function emptyState(seed?: Partial<GameState>): GameState {
  return { ...EMPTY_STATE, ...seed };
}
