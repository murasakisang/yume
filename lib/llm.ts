import type { Msg } from "./types";

export type Provider = {
  baseURL: string;
  apiKey: string;
  model: string;
  temperature: number;
  /**
   * Route through the site's own `/api/free-model` proxy instead of calling the
   * provider from the browser. Used by the free channel, where the key stays on
   * the server.
   */
  proxy?: boolean;
};

const trimBase = (u: string) => u.replace(/\/+$/, "");

function headers(apiKey: string): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) h.Authorization = `Bearer ${apiKey}`;
  return h;
}

function endpoint(p: Provider): string {
  return p.proxy ? "/api/free-model" : `${trimBase(p.baseURL)}/chat/completions`;
}

function payload(
  p: Provider,
  messages: Msg[],
  opts: { stream: boolean; maxTokens: number; model?: string; temperature?: number; kind?: "story" | "state" },
) {
  const base = {
    messages,
    stream: opts.stream,
    temperature: opts.temperature ?? p.temperature,
    max_tokens: opts.maxTokens,
  };
  return p.proxy
    ? { ...base, kind: opts.kind ?? "story" }
    : { ...base, model: opts.model ?? p.model };
}

export function assertProvider(p: Provider) {
  if (!p.proxy && !p.baseURL) throw new Error("还没有配置模型地址（设置 → 模型）");
  if (!p.proxy && !p.model) throw new Error("还没有选择模型（设置 → 模型）");
}

/** Stream plain text deltas from an OpenAI-compatible endpoint. */
export async function* streamChat(
  p: Provider,
  messages: Msg[],
  opts: { maxTokens?: number; signal?: AbortSignal; kind?: "story" | "state" } = {},
): AsyncGenerator<string> {
  assertProvider(p);
  const res = await fetch(endpoint(p), {
    method: "POST",
    headers: p.proxy ? { "Content-Type": "application/json" } : headers(p.apiKey),
    // The free channel is an authenticated route, so it needs the session cookie.
    credentials: p.proxy ? "same-origin" : "omit",
    redirect: "error",
    signal: opts.signal,
    body: JSON.stringify(payload(p, messages, {
      stream: true,
      maxTokens: opts.maxTokens ?? 1600,
      kind: opts.kind,
    })),
  });

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    if (p.proxy) throw new Error(proxyError(detail, res.status));
    throw new Error(apiError(res.status, detail));
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let sawAny = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload) as {
          choices?: { delta?: { content?: string | null }; message?: { content?: string } }[];
        };
        const delta =
          json.choices?.[0]?.delta?.content ?? json.choices?.[0]?.message?.content ?? "";
        if (delta) {
          sawAny = true;
          yield delta;
        }
      } catch {
        // ignore malformed keep-alive fragments
      }
    }
  }

  if (!sawAny) {
    // Some gateways ignore stream:true. Fall back to a single non-streaming call.
    const text = await completeText(p, messages, { maxTokens: opts.maxTokens, signal: opts.signal });
    if (text) yield text;
  }
}

export async function completeText(
  p: Provider,
  messages: Msg[],
  opts: { maxTokens?: number; model?: string; temperature?: number; signal?: AbortSignal; kind?: "story" | "state" } = {},
): Promise<string> {
  assertProvider(p);
  const res = await fetch(endpoint(p), {
    method: "POST",
    headers: p.proxy ? { "Content-Type": "application/json" } : headers(p.apiKey),
    credentials: p.proxy ? "same-origin" : "omit",
    redirect: "error",
    signal: opts.signal,
    body: JSON.stringify(payload(p, messages, {
      stream: false,
      maxTokens: opts.maxTokens ?? 900,
      model: opts.model,
      temperature: opts.temperature,
      kind: opts.kind,
    })),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    // The free proxy returns a short JSON error; surface it as-is.
    if (p.proxy) throw new Error(proxyError(detail, res.status));
    throw new Error(apiError(res.status, detail));
  }
  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return json.choices?.[0]?.message?.content?.trim() ?? "";
}

function proxyError(detail: string, status: number): string {
  try {
    const data = JSON.parse(detail) as { error?: string };
    if (data.error) return data.error;
  } catch {
    // fall through
  }
  return `免费通道出错（HTTP ${status}）。`;
}

export async function listModels(p: {
  baseURL: string;
  apiKey: string;
}): Promise<string[]> {
  if (!p.baseURL) throw new Error("还没有配置模型地址");
  const res = await fetch(`${trimBase(p.baseURL)}/models`, {
    headers: headers(p.apiKey),
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(apiError(res.status, await res.text().catch(() => "")));
  const json = (await res.json()) as { data?: { id: string }[] };
  return (json.data ?? []).map((m) => m.id).filter(Boolean).sort();
}

function apiError(status: number, detail: string): string {
  const hint =
    status === 401 || status === 403
      ? "密钥被拒绝，检查 API Key 是否正确"
      : status === 404
        ? "接口地址不对，通常要以 /v1 结尾"
        : status === 429
          ? "请求太频繁或额度用完了，稍等一会儿"
          : status >= 500
            ? "模型服务端出错，换一个模型试试"
            : "请求失败";
  const clean = detail.replace(/\s+/g, " ").slice(0, 200);
  return `${hint}（HTTP ${status}）${clean ? ` · ${clean}` : ""}`;
}
