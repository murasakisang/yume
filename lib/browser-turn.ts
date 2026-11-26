import { modelBaseUrl, readModelSettings } from "./browser-model-settings";
import { completeText, streamChat } from "./llm";
import { buildStateMessages } from "./prompts";
import type { GameState, Msg, Story } from "./types";

type TurnInput = { sessionId: string; text: string; regenerate: boolean };

type PreparedTurn = {
  headId: string | null;
  interactiveScript?: boolean;
  referenceBook?: boolean;
  messages: Msg[];
  story: Story;
  state: GameState;
  input: string;
  memoryMessages: Msg[];
};

export class TurnConflictError extends Error {}

async function turnRequest<T>(method: "POST" | "PATCH", body: object): Promise<T> {
  const res = await fetch("/api/turn", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 409) throw new TurnConflictError(data?.error ?? "请刷新存档后重试");
  if (!res.ok) throw new Error(data?.error ?? "无法读取或保存存档");
  return data as T;
}

function configuredModel() {
  const settings = readModelSettings();
  if (settings.channel === "free") {
    // Nothing about the provider is known to the browser; the server proxy owns it.
    return {
      provider: {
        baseURL: "/api/free-model",
        apiKey: "",
        model: "free",
        temperature: settings.temperature,
        proxy: true,
      },
      stateModel: "",
      outputLang: settings.outputLang,
    };
  }
  if (!settings.baseUrl || !settings.model) {
    throw new Error("请先在「设置」填写模型接口地址和正文模型，再保存到当前浏览器。");
  }
  return {
    provider: {
      baseURL: modelBaseUrl(settings.baseUrl),
      apiKey: settings.apiKey,
      model: settings.model,
      temperature: settings.temperature,
    },
    stateModel: settings.stateModel,
    outputLang: settings.outputLang,
  };
}

export async function generateBrowserTurn(input: TurnInput, onText: (text: string) => void) {
  const { provider, stateModel, outputLang } = configuredModel();
  const stateProvider = { ...provider, model: stateModel || provider.model };
  const prepared = await turnRequest<PreparedTurn>("POST", {
    ...input,
    outputLang,
  });

  let reply = "";
  try {
    for await (const delta of streamChat(provider, prepared.messages, {
      maxTokens: 1400,
      signal: AbortSignal.timeout(120000),
    })) {
      reply += delta;
      onText(reply);
    }
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("浏览器无法调用模型。请检查网络和服务商的跨域设置（CORS）。");
    }
    throw error;
  }

  if (!reply.trim()) throw new Error("模型没有返回内容，请检查模型配置。");

  // State and long-term memory are optional. A provider failure here should not
  // prevent an otherwise successful reply from being saved.
  const optionalCompletion = (messages: Msg[], temperature?: number) =>
    completeText(stateProvider, messages, {
      maxTokens: 700,
      temperature,
      kind: "state",
      signal: AbortSignal.timeout(20000),
    }).catch(() => undefined);
  const stateMessages = buildStateMessages({
    story: prepared.story,
    state: prepared.state,
    userText: prepared.input || "（继续）",
    reply,
    outputLang,
  });
  if (prepared.interactiveScript) {
    stateMessages[0].content += `

额外返回以下顶层字段：
${prepared.referenceBook ? '- "advanceSource": 布尔值。眼前剧情确实转入下一个相邻原著节拍才为 true。仍在同一场景，或玩家改变了原走向，写 false。' : ""}
- "ending": 只有正文已写出由玩家决定造成的完整收束时，返回简短结局名并令 choices 为 []；其余情况返回 null。普通对话、暂时受挫或单个场景结束都不算结局。
选项应提供不同目标或后果，也允许暂缓眼前事件。多记一条能影响后续的行动结果到 state.flags 或 state.log。`;
  }
  const [stateResult, memory] = await Promise.all([
    optionalCompletion(stateMessages, 0.4),
    prepared.memoryMessages.length ? optionalCompletion(prepared.memoryMessages) : undefined,
  ]);

  await turnRequest("PATCH", { ...input, headId: prepared.headId, reply, stateResult, memory });
}
