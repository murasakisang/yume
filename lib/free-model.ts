/**
 * The site's own model, offered to signed-in visitors as a free channel.
 *
 * Everything here is server-only: the upstream address, the model name and the
 * key never reach the browser. The browser only knows the public path
 * `/api/free-model`, which forwards to this provider.
 */

export type FreeModel = {
  baseUrl: string;
  apiKey: string;
  model: string;
  stateModel: string;
};

const trimBase = (value: string) => value.replace(/\/+$/, "");

export function freeModel(): FreeModel | undefined {
  const baseUrl = process.env.FREE_MODEL_BASE_URL?.trim();
  const model = process.env.FREE_MODEL_NAME?.trim();
  if (!baseUrl || !model) return undefined;
  return {
    baseUrl: trimBase(baseUrl),
    apiKey: process.env.FREE_MODEL_API_KEY?.trim() ?? "",
    model,
    stateModel: process.env.FREE_MODEL_STATE_NAME?.trim() || model,
  };
}

/** Public description of the free channel — safe to send to the browser. */
export function freeModelStatus() {
  const configured = Boolean(freeModel());
  const limit = Number(process.env.FREE_DAILY_TURNS ?? 0);
  return {
    available: configured,
    label: "本站免费通道",
    dailyTurns: Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 60,
  };
}

/** Generous ceilings so the channel cannot be used as a general-purpose proxy. */
export const FREE_MAX_MESSAGES = 40;
export const FREE_MAX_CHARS = 24000;

export function sanitizeMessages(value: unknown): { role: string; content: string }[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > FREE_MAX_MESSAGES) return null;
  const out: { role: string; content: string }[] = [];
  let total = 0;
  for (const entry of value) {
    if (!entry || typeof entry !== "object") return null;
    const { role, content } = entry as { role?: unknown; content?: unknown };
    if (role !== "system" && role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;
    total += content.length;
    if (total > FREE_MAX_CHARS) return null;
    out.push({ role, content });
  }
  return out;
}
