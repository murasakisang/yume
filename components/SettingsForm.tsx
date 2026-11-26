"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_MODEL_SETTINGS,
  MODEL_SETTINGS_KEY,
  modelBaseUrl,
  readModelSettings,
  type ModelSettings,
} from "@/lib/browser-model-settings";
import { listModels } from "@/lib/llm";

export function SettingsForm({ free }: { free: { available: boolean; label: string; dailyTurns: number } }) {
  const [settings, setSettings] = useState(DEFAULT_MODEL_SETTINGS);
  const [ready, setReady] = useState(false);
  const { channel, baseUrl, apiKey, model, stateModel, outputLang, temperature } = settings;
  const own = channel === "own";

  function update<K extends keyof ModelSettings>(key: K, value: ModelSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  const [models, setModels] = useState<string[]>([]);
  const [status, setStatus] = useState<{ kind: "idle" | "ok" | "err" | "busy"; text: string }>({
    kind: "idle",
    text: "",
  });

  useEffect(() => {
    try {
      setSettings(readModelSettings());
    } catch {
      setStatus({ kind: "err", text: "当前浏览器无法读取本地存储。" });
    } finally {
      setReady(true);
    }
  }, []);

  async function probe() {
    setStatus({ kind: "busy", text: "正在连接…" });
    setModels([]);
    if (!own) {
      try {
        const res = await fetch("/api/free-model", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: [{ role: "user", content: "回复两个字：可用" }], max_tokens: 600, stream: false }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error ?? "免费通道暂时不可用");
        setStatus({ kind: "ok", text: "免费通道可用。" });
      } catch (e) {
        setStatus({ kind: "err", text: e instanceof Error ? e.message : "免费通道暂时不可用" });
      }
      return;
    }
    try {
      const models = await listModels({ baseURL: modelBaseUrl(baseUrl), apiKey: apiKey.trim() });
      setModels(models);
      setStatus({ kind: "ok", text: `连接成功，可用模型 ${models.length} 个。` });
      if (models.length && !model.trim()) update("model", models[0]);
    } catch (e) {
      setStatus({ kind: "err", text: e instanceof TypeError
        ? "浏览器无法连接该接口。请检查网络和接口是否允许余白网站跨域访问（CORS）。"
        : e instanceof Error ? e.message : "连接失败" });
    }
  }

  function save() {
    try {
      const next = {
        ...settings,
        baseUrl: own && baseUrl.trim() ? modelBaseUrl(baseUrl) : "",
        apiKey: own ? apiKey.trim() : "",
        model: own ? model.trim() : "",
        stateModel: own ? stateModel.trim() : "",
      };
      if (own && (!next.baseUrl || !next.model)) {
        setStatus({ kind: "err", text: "用自己的模型时，接口地址和正文模型都要填。" });
        return;
      }
      localStorage.setItem(MODEL_SETTINGS_KEY, JSON.stringify(next));
      setSettings(next);
      setStatus({ kind: "ok", text: "已保存到当前浏览器。" });
    } catch (e) {
      setStatus({ kind: "err", text: e instanceof Error ? e.message : "保存失败" });
    }
  }

  const field =
    "w-full rounded-sm border border-[color-mix(in_oklab,var(--color-paper)_14%,transparent)] bg-ink-2/70 px-3 py-2 text-[13.5px] text-paper placeholder:text-paper-faint focus:border-[color-mix(in_oklab,var(--color-verm)_50%,transparent)] focus:outline-none";
  const label = "text-[12px] tracking-[0.08em] text-paper-faint";

  return (
    <div className="space-y-9">
      <section>
        <h2 className="font-serif text-[17px] text-paper">用哪个模型</h2>
        <div className="mt-4 grid gap-2">
          <label className={`flex cursor-pointer items-start gap-3 rounded-sm border px-3.5 py-3 ${
            own ? "border-paper/15" : "border-verm/70 bg-ink-2"
          } ${free.available ? "" : "opacity-40"}`}>
            <input type="radio" name="channel" value="free" checked={!own}
              disabled={!free.available}
              onChange={() => { update("channel", "free"); setStatus({ kind: "idle", text: "" }); }}
              className="mt-0.5 accent-verm" />
            <span className="min-w-0">
              <span className="block text-[13.5px] text-paper">{free.label}</span>
              <span className="mt-0.5 block text-[11.5px] leading-relaxed text-paper-faint">
                {free.available
                  ? `不用填任何密钥，每天约 ${free.dailyTurns} 回合。`
                  : "暂未开放。"}
              </span>
            </span>
          </label>
          <label className={`flex cursor-pointer items-start gap-3 rounded-sm border px-3.5 py-3 ${
            own ? "border-verm/70 bg-ink-2" : "border-paper/15"
          }`}>
            <input type="radio" name="channel" value="own" checked={own}
              onChange={() => { update("channel", "own"); setStatus({ kind: "idle", text: "" }); }}
              className="mt-0.5 accent-verm" />
            <span className="min-w-0">
              <span className="block text-[13.5px] text-paper">用我自己的模型</span>
              <span className="mt-0.5 block text-[11.5px] leading-relaxed text-paper-faint">
                填你自己的 OpenAI 兼容接口和 API Key，只保存在这台设备的浏览器里。
              </span>
            </span>
          </label>
        </div>
      </section>

      <section className={own ? "" : "hidden"} aria-hidden={!own}>
        <h2 className="font-serif text-[17px] text-paper">我的模型</h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-paper-dim">
          浏览器直接调用该接口，服务商需允许跨域访问（CORS）。
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label className={label} htmlFor="baseUrl">
              接口地址
            </label>
            <input
              id="baseUrl"
              className={`${field} mt-1.5`}
              value={baseUrl}
              onChange={(e) => { update("baseUrl", e.target.value); setModels([]); }}
              placeholder="https://api.example.com/v1"
              spellCheck={false}
            />
          </div>

          <div>
            <label className={label} htmlFor="apiKey">
              API Key
            </label>
            <input
              id="apiKey"
              type="password"
              autoComplete="off"
              className={`${field} mt-1.5`}
              value={apiKey}
              onChange={(e) => update("apiKey", e.target.value)}
              placeholder="按服务商要求填写"
              spellCheck={false}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="model">
                正文模型
              </label>
              <input
                id="model"
                className={`${field} mt-1.5`}
                value={model}
                onChange={(e) => update("model", e.target.value)}
                list="model-options"
                spellCheck={false}
              />
              <datalist id="model-options">
                {models.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
            <div>
              <label className={label} htmlFor="stateModel">
                状态 / 记忆模型
              </label>
              <input
                id="stateModel"
                className={`${field} mt-1.5`}
                value={stateModel}
                onChange={(e) => update("stateModel", e.target.value)}
                list="model-options"
                spellCheck={false}
              />
              <p className="mt-1.5 text-[11px] text-paper-faint">
                留空时使用正文模型。
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="lang">
                输出语言
              </label>
              <select
                id="lang"
                className={`${field} mt-1.5`}
                value={outputLang}
                onChange={(e) => update("outputLang", e.target.value)}
              >
                <option value="zh-CN">简体中文</option>
                <option value="zh-TW">繁體中文</option>
                <option value="en">English</option>
                <option value="ja">日本語</option>
              </select>
            </div>
            <div>
              <label className={label} htmlFor="temp">
                温度 <span className="tabular-nums text-paper-dim">{temperature.toFixed(2)}</span>
              </label>
              <input
                id="temp"
                type="range"
                min={0.2}
                max={1.6}
                step={0.05}
                value={temperature}
                onChange={(e) => update("temperature", Number(e.target.value))}
                className="mt-3 w-full"
              />
              <p className="mt-1 text-[11px] text-paper-faint">
                低更稳，高更敢写。建议 0.9–1.2。
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={!ready || status.kind === "busy"}
            className="btn-primary rounded-sm px-5 py-2.5 text-[13.5px] font-medium"
          >
            保存
          </button>
          <button
            type="button"
            onClick={probe}
            disabled={!ready || status.kind === "busy"}
            className="rounded-sm border border-[color-mix(in_oklab,var(--color-paper)_16%,transparent)] px-4 py-2.5 text-[13px] text-paper-dim transition-colors hover:border-[color-mix(in_oklab,var(--color-paper)_32%,transparent)] hover:text-paper"
          >
            测试连接
          </button>
          {status.text && (
            <p
              role="status"
              className={`text-[12px] leading-relaxed ${
                status.kind === "err"
                  ? "text-verm-soft"
                  : status.kind === "ok"
                    ? "text-jade"
                    : "text-paper-faint"
              }`}
            >
              {status.text}
            </p>
          )}
        </div>
      </section>

      <section className="border-t border-[color-mix(in_oklab,var(--color-paper)_8%,transparent)] pt-8">
        <h2 className="font-serif text-[17px] text-paper">账号与存档</h2>
        <ul className="mt-3 space-y-1.5 text-[12.5px] leading-relaxed text-paper-dim">
          <li>· 每个账号只看得到自己的存档，别人登录后看不到。</li>
          <li>· 免费通道每天约 {free.dailyTurns} 回合，按账号计算，隔日重置。</li>
          <li>· 模型配置和 API Key 只存在当前浏览器，不写到服务器。</li>
        </ul>
      </section>

      <section className="border-t border-[color-mix(in_oklab,var(--color-paper)_8%,transparent)] pt-8">
        <h2 className="font-serif text-[17px] text-paper">还没做的</h2>
        <ul className="mt-3 space-y-1.5 text-[12.5px] leading-relaxed text-paper-dim">
          <li>· 创作者上传作品与分成</li>
          <li>· 场景配图与角色语音</li>
          <li>· 内容分级与审核</li>
        </ul>
      </section>
    </div>
  );
}
