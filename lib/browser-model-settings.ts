export const MODEL_SETTINGS_KEY = "yume:model-settings";

export const DEFAULT_MODEL_SETTINGS = {
  /** "free" uses the site's own model through /api/free-model; "own" uses the fields below. */
  channel: "free" as "free" | "own",
  baseUrl: "",
  apiKey: "",
  model: "",
  stateModel: "",
  outputLang: "zh-CN",
  temperature: 1,
};

export type ModelSettings = typeof DEFAULT_MODEL_SETTINGS;

export function outputLanguage(value: unknown): string {
  return typeof value === "string" && ["zh-CN", "zh-TW", "en", "ja"].includes(value)
    ? value : DEFAULT_MODEL_SETTINGS.outputLang;
}

export function modelBaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("请输入完整的模型接口地址。");
  }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(loopback && url.protocol === "http:")) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error("请输入 HTTPS 接口地址。本机服务可使用 HTTP。");
  }
  if (typeof window !== "undefined" && url.origin === window.location.origin) {
    throw new Error("请填写模型服务商的接口地址。");
  }
  return url.href.replace(/\/+$/, "");
}

export function readModelSettings(): ModelSettings {
  const raw = localStorage.getItem(MODEL_SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_MODEL_SETTINGS };
  try {
    const data = JSON.parse(raw) as Partial<ModelSettings> | null;
    const string = (value: unknown) => typeof value === "string" ? value : "";
    return {
      channel: data?.channel === "own" ? "own" : "free",
      baseUrl: string(data?.baseUrl),
      apiKey: string(data?.apiKey),
      model: string(data?.model),
      stateModel: string(data?.stateModel),
      outputLang: outputLanguage(data?.outputLang),
      temperature: typeof data?.temperature === "number" && Number.isFinite(data.temperature)
        ? Math.min(1.6, Math.max(0.2, data.temperature)) : DEFAULT_MODEL_SETTINGS.temperature,
    };
  } catch {
    return { ...DEFAULT_MODEL_SETTINGS };
  }
}
