"use client";

import Link from "next/link";
import Image from "next/image";
import { AccountButton } from "@/components/AccountButton";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState, Mode, Story } from "@/lib/types";
import { generateBrowserTurn, TurnConflictError } from "@/lib/browser-turn";
import { WUTAN_PANELS } from "@/lib/wutan-art";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  choices: string[];
  scene?: string;
};

type Props = {
  sessionId: string;
  mode: Mode;
  scripted: boolean;
  title: string;
  story: Pick<Story, "slug" | "title" | "characters" | "chatWith" | "cover">;
  initialState: GameState;
  initialMessages: ChatMessage[];
  memory: string;
  turn: number;
};

function Paragraphs({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).filter((b) => b.trim());
  return (
    <>
      {blocks.map((block, i) => {
        if (/^(第[^ ]+章|尾声|全剧终) · [^\n]+$/.test(block)) {
          return <h2 key={i} className="font-serif text-lg font-semibold text-paper">{block}</h2>;
        }
        const parts = block.split(/(「[^」]*」)/g).filter(Boolean);
        return (
          <p key={i}>
            {parts.map((part, j) =>
              part.startsWith("「") ? (
                <span key={j} className="speech">
                  {part}
                </span>
              ) : (
                <span key={j}>{part}</span>
              ),
            )}
          </p>
        );
      })}
    </>
  );
}

function StatePanel({
  state,
  story,
  memory,
  turn,
}: {
  state: GameState;
  story: Props["story"];
  memory: string;
  turn: number;
}) {
  const affinityTone = (v: number) =>
    v >= 40 ? "text-jade" : v <= -20 ? "text-verm-soft" : "text-paper-dim";

  return (
    <div className="space-y-7 text-[12.5px]">
      <div>
        <p className="flex items-baseline justify-between text-[11px] tracking-[0.14em] text-paper-faint">
          <span>此刻</span>
          <span className="tabular-nums">第 {turn + 1} 回合</span>
        </p>
        {state.chapter && <p className="mt-2 font-serif text-[14.5px] text-paper">{state.chapter}</p>}
        <p className="mt-2 font-serif text-[14.5px] leading-relaxed text-paper">
          {state.time || "—"}
          <span className="mx-1.5 text-paper-faint">/</span>
          {state.place || "—"}
        </p>
      </div>

      {state.rank && (
        <p className="text-paper-dim">境界 <span className="ml-2 text-paper">{state.rank}</span></p>
      )}

      {state.stats.length > 0 && (
        <div>
          <p className="text-[11px] tracking-[0.14em] text-paper-faint">状态</p>
          <ul className="mt-2.5 space-y-2.5">
            {state.stats.map((s) => {
              const pct = Math.max(0, Math.min(100, (s.value / Math.max(1, s.max)) * 100));
              return (
                <li key={s.label}>
                  <p className="flex items-baseline justify-between">
                    <span className="text-paper-dim">{s.label}</span>
                    <span className="tabular-nums text-paper">{s.value}</span>
                  </p>
                  <div className="stat-bar mt-1.5 rounded-full">
                    <i style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {state.affinity.length > 0 && (
        <div>
          <p className="text-[11px] tracking-[0.14em] text-paper-faint">关系</p>
          <ul className="mt-2 space-y-1.5">
            {state.affinity.map((a) => (
              <li key={a.name} className="flex items-baseline justify-between gap-2">
                <span className="text-paper-dim">{a.name}</span>
                <span className={`tabular-nums ${affinityTone(a.value)}`}>
                  {a.value > 0 ? `+${a.value}` : a.value}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {state.inventory.length > 0 && (
        <div>
          <p className="text-[11px] tracking-[0.14em] text-paper-faint">随身</p>
          <ul className="mt-2 space-y-1">
            {state.inventory.map((item) => (
              <li key={item} className="text-paper-dim">
                · {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {state.flags.length > 0 && (
        <div>
          <p className="text-[11px] tracking-[0.14em] text-paper-faint">线索</p>
          <ul className="mt-2 space-y-1">
            {state.flags.slice(-6).map((f) => (
              <li key={f} className="text-paper-faint">
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}

      {state.log.length > 0 && (
        <div>
          <p className="text-[11px] tracking-[0.14em] text-paper-faint">经过</p>
          <ul className="mt-2 space-y-1">
            {state.log.slice(-4).map((l, i) => (
              <li key={`${l}-${i}`} className="text-paper-faint">
                {l}
              </li>
            ))}
          </ul>
        </div>
      )}

      {memory && (
        <details className="group">
          <summary className="cursor-pointer list-none text-[11px] tracking-[0.14em] text-paper-faint transition-colors hover:text-paper-dim">
            长期记忆 <span className="group-open:hidden">· 展开</span>
          </summary>
          <p className="mt-2 whitespace-pre-wrap text-[12px] leading-[1.85] text-paper-faint">
            {memory}
          </p>
        </details>
      )}

      {story.characters.length > 0 && (
        <div className="border-t border-[color-mix(in_oklab,var(--color-paper)_8%,transparent)] pt-5">
          <p className="text-[11px] tracking-[0.14em] text-paper-faint">在场人</p>
          <ul className="mt-2 space-y-1.5">
            {story.characters.map((c) => (
              <li key={c.name} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: c.color }}
                />
                <span className="text-paper-dim">{c.name}</span>
                <span className="text-[11px] text-paper-faint">{c.role}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function PlayClient({
  sessionId,
  mode,
  scripted,
  title,
  story,
  initialState,
  initialMessages,
  memory,
  turn,
}: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [state, setState] = useState<GameState>(initialState);
  const [memoryText, setMemoryText] = useState(memory);
  const [turnCount, setTurnCount] = useState(turn);
  const [streaming, setStreaming] = useState("");
  const [choices, setChoices] = useState<string[]>(
    [...initialMessages].reverse().find((m) => m.role === "assistant")?.choices ?? [],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [turnConflict, setTurnConflict] = useState(false);
  const [draft, setDraft] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const latestSceneRef = useRef<HTMLDivElement>(null);
  const latest = messages.at(-1);
  const latestSceneId = scripted && latest?.scene ? latest.id : undefined;
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback((smooth = true) => {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  // Land at the newest line on entry, without animating.
  useEffect(() => {
    if (latestSceneRef.current) return;
    if (!story.cover || turn > 0) scrollToBottom(false);
  }, [scrollToBottom, story.cover, turn]);

  useEffect(() => {
    if (latestSceneId) latestSceneRef.current?.scrollIntoView({ block: "start" });
  }, [latestSceneId]);

  // Follow the stream only while the reader is already near the end.
  useEffect(() => {
    if (latestSceneId || (story.cover && messages.length === 1)) return;
    const nearBottom =
      document.documentElement.scrollHeight -
        window.scrollY -
        window.innerHeight <
      240;
    if (nearBottom) scrollToBottom(false);
  }, [streaming, messages.length, scrollToBottom, story.cover, latestSceneId]);

  const reload = useCallback(async () => {
    const res = await fetch(`/api/sessions/${sessionId}`);
    if (!res.ok) return;
    const data = (await res.json()) as {
      session: { state: GameState; memory: string; turn: number };
      messages: ChatMessage[];
    };
    setMessages(data.messages);
    setState(data.session.state);
    setMemoryText(data.session.memory);
    setTurnCount(data.session.turn);
    const last = [...data.messages].reverse().find((m) => m.role === "assistant");
    setChoices(last?.choices ?? []);
    setStreaming("");
  }, [sessionId]);

  const send = useCallback(
    async (text: string, opts: { regenerate?: boolean } = {}) => {
      if (busy) return;
      const trimmed = text.trim();
      if (!opts.regenerate && !trimmed) return;

      setBusy(true);
      setError("");
      setTurnConflict(false);
      setStreaming("");
      setChoices([]);
      setDraft("");

      const pendingId = `local-${Date.now()}`;
      if (!opts.regenerate) {
        setMessages((prev) => [
          ...prev,
          { id: pendingId, role: "user", content: trimmed, choices: [] },
        ]);
      }
      if (!scripted) setTimeout(() => scrollToBottom(), 60);

      try {
        await generateBrowserTurn({
          sessionId,
          text: trimmed,
          regenerate: Boolean(opts.regenerate),
        }, setStreaming);
        await reload();
        scrollToBottom();
      } catch (e) {
        setError(e instanceof Error ? e.message : "生成失败");
        setTurnConflict(e instanceof TurnConflictError);
        setStreaming("");
        setDraft(trimmed);
        setChoices(choices);
        if (!opts.regenerate) {
          setMessages((prev) => prev.filter((m) => m.id !== pendingId));
        }
      } finally {
        setBusy(false);
      }
    },
    [busy, choices, reload, scripted, scrollToBottom, sessionId],
  );

  async function rewindTo(messageId: string) {
    if (busy) return;
    await fetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ headId: messageId }),
    });
    setError("");
    await reload();
  }

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-[color-mix(in_oklab,var(--color-paper)_10%,transparent)] bg-[color-mix(in_oklab,var(--color-ink)_85%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-5 sm:px-8">
          <Link
            href={`/s/${story.slug}`}
            className="shrink-0 text-[12.5px] text-paper-faint transition-colors hover:text-paper"
          >
            ← {story.title}
          </Link>
          <p className="min-w-0 flex-1 truncate text-center font-serif text-[14.5px] text-paper">
            {mode === "chat" ? `${title}` : title}
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              className="text-[12.5px] text-paper-faint transition-colors hover:text-paper lg:hidden"
            >
              状态
            </button>
            <Link
              href="/settings"
              className="text-[12.5px] text-paper-faint transition-colors hover:text-paper"
            >
              设置
            </Link>
            <AccountButton />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-10 px-5 sm:px-8">
        <main className={`mx-auto w-full min-w-0 max-w-[46rem] flex-1 pt-9 ${scripted ? "pb-56" : "pb-40"}`}>
          {story.cover && state.edition !== "epub" && !(messages[0]?.scene && WUTAN_PANELS[messages[0].scene]) && (
            <figure className="mb-7">
              <div className="relative aspect-[16/9] max-h-72 overflow-hidden rounded-sm">
                <Image
                  src={story.cover.src}
                  alt={story.cover.alt}
                  fill
                  unoptimized
                  className="object-cover object-[center_43%]"
                />
              </div>
              <figcaption className="mt-2 text-xs text-paper-faint">{story.cover.alt}</figcaption>
            </figure>
          )}
          <div className="prose-story space-y-7">
            {state.edition === "epub" && (
              <p>从{state.chapter ?? "当前章节"}继续。写下萧炎接下来要说的话或要做的事。</p>
            )}
            {messages.map((m, idx) => {
              const isLast = idx === messages.length - 1;
              if (m.role === "user") {
                return (
                  <p
                    key={m.id}
                    className="fade-turn border-l-2 border-[color-mix(in_oklab,var(--color-verm)_50%,transparent)] pl-3.5 font-sans text-[13px] leading-relaxed text-paper-faint"
                  >
                    {m.content}
                  </p>
                );
              }
              const panel = m.scene ? WUTAN_PANELS[m.scene] : undefined;
              return (
                <div key={m.id} ref={isLast && m.scene ? latestSceneRef : undefined} className="group relative fade-turn scroll-mt-20">
                  {panel && (
                    <figure className="mb-5">
                      <Image
                        src={panel.src}
                        alt={panel.alt}
                        width={panel.width}
                        height={panel.height}
                        loading={isLast ? "eager" : "lazy"}
                        unoptimized
                        className="mx-auto block h-auto max-h-[23rem] w-auto max-w-full rounded-sm object-contain"
                      />
                      <figcaption className="mt-2 text-center text-xs text-paper-faint">
                        <a
                          href={`https://m.ac.qq.com/chapter/index/id/531040/cid/${panel.issue}`}
                          className="underline underline-offset-4 hover:text-paper"
                          target="_blank"
                          rel="noreferrer"
                        >
                          腾讯动漫漫画 · 第 {panel.issue} 话
                        </a>
                      </figcaption>
                    </figure>
                  )}
                  <Paragraphs text={m.content} />
                  {!busy && (
                    <div className={`mt-2 flex gap-3 font-sans text-[11.5px] text-paper-faint ${scripted ? "" : "opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100"}`}>
                      {!scripted && isLast && (
                        <button
                          type="button"
                          onClick={() => send("", { regenerate: true })}
                          className="transition-colors hover:text-paper"
                        >
                          重写这段
                        </button>
                      )}
                      {(scripted ? !isLast : idx > 0) && (
                        <button
                          type="button"
                          onClick={() => rewindTo(m.id)}
                          className="transition-colors hover:text-paper"
                        >
                          从这里重新开始
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {streaming && (
              <div aria-live="polite">
                <Paragraphs text={streaming} />
                <span className="mt-1 inline-block h-4 w-[2px] animate-pulse bg-verm align-middle" />
              </div>
            )}

            {busy && !streaming && (
              <p className="font-sans text-[12.5px] text-paper-faint">{scripted ? "正在打开下一幕…" : "正在续写…"}</p>
            )}
          </div>

          {error && (
            <div className="mt-6 border-l-2 border-verm pl-3.5 font-sans text-[12.5px] leading-relaxed text-verm-soft">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => turnConflict
                  ? reload().then(() => setError(""))
                  : send(draft, { regenerate: !scripted && !draft && Boolean(lastAssistant) })}
                className="mt-1.5 text-paper-dim underline underline-offset-4 hover:text-paper"
              >
                {turnConflict ? "刷新存档" : "再试一次"}
              </button>
            </div>
          )}

          <div ref={bottomRef} />
        </main>

        <aside className="hidden w-[248px] shrink-0 border-l border-[color-mix(in_oklab,var(--color-paper)_8%,transparent)] pl-7 pt-9 lg:block">
          <div className="sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto pb-8">
            <StatePanel state={state} story={story} memory={memoryText} turn={turnCount} />
          </div>
        </aside>
      </div>

      {/* dock */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[color-mix(in_oklab,var(--color-paper)_12%,transparent)] bg-[color-mix(in_oklab,var(--color-ink)_92%,transparent)] backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-8">
          {choices.length > 0 && !busy && (
            <div className="mb-2.5 flex flex-wrap gap-2">
              {choices.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => send(c)}
                  style={{ animationDelay: `${i * 70}ms` }}
                  className="choice-chip max-w-full rounded-sm border border-[color-mix(in_oklab,var(--color-paper)_16%,transparent)] bg-ink-2/60 px-3 py-1.5 text-[12.5px] text-paper-dim transition-colors hover:border-[color-mix(in_oklab,var(--color-verm)_60%,transparent)] hover:text-paper"
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          {scripted && !busy && state.ending ? (
            <p className="pb-1 text-[12.5px] text-paper-faint" aria-live="polite">
              结局 · {state.ending} · 进度已保存
            </p>
          ) : (
            <>
              <div className="flex items-end gap-2.5">
                <textarea
                  ref={inputRef}
                  aria-label={scripted ? "自己写动作或台词" : "输入动作或台词"}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send(draft);
                    }
                  }}
                  maxLength={2000}
                  rows={1}
                  placeholder={scripted ? "自己写动作或台词…" : mode === "chat" ? "说点什么…" : "你要做什么…"}
                  className="max-h-32 min-h-[42px] min-w-0 flex-1 resize-none rounded-sm border border-[color-mix(in_oklab,var(--color-paper)_14%,transparent)] bg-ink-2/70 px-3.5 py-2.5 text-[14px] leading-relaxed text-paper placeholder:text-paper-faint focus:border-[color-mix(in_oklab,var(--color-verm)_50%,transparent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => send(draft)}
                  disabled={busy || !draft.trim()}
                  className="btn-primary h-[42px] shrink-0 rounded-sm px-5 text-[13.5px] font-medium"
                >
                  {busy ? "…" : scripted ? "发送" : "继续"}
                </button>
              </div>
              <p className="mt-2 flex items-center justify-between gap-3 text-[11px] text-paper-faint">
                <span>
                  {busy ? "正在续写…" : scripted ? (
                    <>你的行动会改变剧情 · <Link href="/settings" className="underline underline-offset-4">模型设置</Link></>
                  ) : "写行动、写台词、写念头都可以 · Enter 发送"}
                </span>
                <span className="hidden shrink-0 tabular-nums sm:inline">
                  第 {turnCount + 1} 回合 · {state.place || "—"}
                </span>
              </p>
            </>
          )}
        </div>
      </div>

      {/* mobile state sheet */}
      {panelOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="关闭状态面板"
            onClick={() => setPanelOpen(false)}
            className="absolute inset-0 bg-black/60"
          />
          <div className="absolute inset-y-0 right-0 w-[82%] max-w-sm overflow-y-auto border-l border-[color-mix(in_oklab,var(--color-paper)_12%,transparent)] bg-ink-2 px-5 py-5">
            <div className="mb-5 flex items-center justify-between">
              <p className="font-serif text-[15px] text-paper">当前状态</p>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="text-[12.5px] text-paper-faint"
              >
                收起
              </button>
            </div>
            <StatePanel
              state={state}
              story={story}
              memory={memoryText}
              turn={turnCount}
            />
          </div>
        </div>
      )}
    </div>
  );
}
