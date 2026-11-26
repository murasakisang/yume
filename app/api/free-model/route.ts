import { saveOwner } from "@/lib/save-owner";
import {
  FREE_MAX_CHARS,
  FREE_MAX_MESSAGES,
  freeModel,
  sanitizeMessages,
} from "@/lib/free-model";
import { quotaLeft, takeQuota } from "@/lib/free-quota";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Server-side proxy for the site's free model.
 *
 * The browser never learns the upstream URL, model id or key: it posts an
 * OpenAI-shaped body here and gets the upstream stream straight back.
 */
export async function POST(req: Request) {
  const owner = await saveOwner();
  if (owner === undefined) return json({ error: "未登录" }, 401);
  // Before accounts are on, everyone shares one bucket; with Clerk each user has their own.
  const quotaKey = owner ?? "shared";

  const provider = freeModel();
  if (!provider) return json({ error: "本站免费通道尚未开放。" }, 503);

  const body = (await req.json().catch(() => null)) as {
    messages?: unknown;
    kind?: unknown;
    stream?: unknown;
    temperature?: unknown;
    max_tokens?: unknown;
  } | null;
  if (!body) return json({ error: "请求格式不对。" }, 400);

  const messages = sanitizeMessages(body.messages);
  if (!messages) {
    return json({ error: `内容过长或格式不对（最多 ${FREE_MAX_MESSAGES} 条、${FREE_MAX_CHARS} 字）。` }, 400);
  }

  const kind = body.kind === "state" ? "state" : "story";
  if (quotaLeft(quotaKey, kind) <= 0) {
    return json({ error: "今天的免费额度用完了。明天再来，或在设置里填自己的模型。" }, 429);
  }
  takeQuota(quotaKey, kind);

  const temperature = typeof body.temperature === "number" && Number.isFinite(body.temperature)
    ? Math.min(1.6, Math.max(0.2, body.temperature))
    : 1;
  // Reasoning models spend part of the budget before writing, so keep a floor.
  const requested = typeof body.max_tokens === "number" && Number.isFinite(body.max_tokens)
    ? Math.floor(body.max_tokens)
    : 1400;
  const maxTokens = Math.min(3000, Math.max(600, requested));

  const upstream = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(provider.apiKey ? { Authorization: `Bearer ${provider.apiKey}` } : {}),
    },
    signal: AbortSignal.timeout(240000),
    body: JSON.stringify({
      model: kind === "state" ? provider.stateModel : provider.model,
      messages,
      stream: body.stream !== false,
      temperature,
      max_tokens: maxTokens,
    }),
  }).catch(() => undefined);

  if (!upstream) return json({ error: "免费通道暂时连不上，稍后再试。" }, 502);
  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    // Never echo upstream text that might contain account details.
    console.error("free-model upstream", upstream.status, detail.slice(0, 300));
    return json({ error: `免费通道出错（HTTP ${upstream.status}），稍后再试。` }, 502);
  }

  const streaming = (upstream.headers.get("content-type") ?? "").includes("event-stream") || body.stream !== false;
  const payloadBody = streaming ? scrubStream(upstream.body) : await scrubJson(upstream.body);
  return new Response(payloadBody, {
      status: 200,
      headers: {
        "Content-Type": streaming ? "text/event-stream; charset=utf-8" : "application/json; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
      },
    },
  );
}

/**
 * Hide which upstream model answers, and drop its reasoning trace. Visitors get
 * an ordinary OpenAI-shaped stream that only says `free`.
 */
function scrubStream(body: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  const clean = (line: string): string => {
    if (!line.startsWith("data:")) return line;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") return line;
    try {
      const json = JSON.parse(payload) as {
        model?: string;
        choices?: { delta?: Record<string, unknown>; message?: Record<string, unknown> }[];
      };
      json.model = "free";
      for (const choice of json.choices ?? []) {
        for (const key of ["delta", "message"] as const) {
          const part = choice[key];
          if (!part) continue;
          delete part.reasoning_content;
          delete part.reasoning;
          delete part.provider_specific_fields;
        }
      }
      return `data: ${JSON.stringify(json)}`;
    } catch {
      return line;
    }
  };

  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        if (lines.length) controller.enqueue(encoder.encode(lines.map(clean).join("\n") + "\n"));
      },
      flush(controller) {
        if (buffer) controller.enqueue(encoder.encode(clean(buffer)));
      },
    }),
  );
}

async function scrubJson(body: ReadableStream<Uint8Array>): Promise<string> {
  const raw = await new Response(body).text();
  try {
    const json = JSON.parse(raw) as {
      model?: string;
      choices?: { message?: Record<string, unknown> }[];
    };
    json.model = "free";
    for (const choice of json.choices ?? []) {
      const message = choice.message;
      if (!message) continue;
      delete message.reasoning_content;
      delete message.reasoning;
      delete message.provider_specific_fields;
    }
    return JSON.stringify(json);
  } catch {
    return JSON.stringify({ error: "免费通道返回了无法解析的内容。" });
  }
}

function json(payload: unknown, status: number) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
