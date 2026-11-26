"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Mode } from "@/lib/types";

export function StartStory({
  slug,
  modes,
  chatWith,
  roles,
}: {
  slug: string;
  modes: Mode[];
  chatWith?: string;
  roles?: { id: string; name: string; scene: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<Mode | null>(null);
  const [error, setError] = useState("");
  const [character, setCharacter] = useState<string>();

  async function start(mode: Mode) {
    setBusy(mode);
    setError("");
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, mode, character }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !data.id) throw new Error(data.error ?? "创建存档失败");
      router.push(`/play/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "创建存档失败");
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      {roles && (
        <fieldset className="grid gap-2">
          <legend className="mb-3 font-serif text-[15px] text-paper">选择你要扮演的角色</legend>
          {roles.map((role) => (
            <label key={role.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-sm border border-paper/15 px-3 py-2 has-checked:border-verm/70 has-checked:bg-ink-2">
              <input type="radio" name="story-character" value={role.id}
                checked={character === role.id} onChange={() => setCharacter(role.id)}
                disabled={busy !== null} className="accent-verm" />
              <span className="font-serif text-sm text-paper">{role.name}</span>
              <span className="ml-auto text-xs text-paper-dim">{role.scene}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => start("story")}
          disabled={busy !== null || Boolean(roles && !character)}
          className="btn-primary rounded-sm px-5 py-2.5 text-[14px] font-medium"
        >
          {busy === "story" ? "正在打开…" : "开始故事"}
        </button>
        {modes.includes("chat") && (
          <button
            type="button"
            onClick={() => start("chat")}
            disabled={busy !== null}
            className="rounded-sm border border-[color-mix(in_oklab,var(--color-paper)_16%,transparent)] px-5 py-2.5 text-[14px] text-paper-dim transition-colors hover:border-[color-mix(in_oklab,var(--color-paper)_32%,transparent)] hover:text-paper disabled:opacity-50"
          >
            {busy === "chat" ? "正在接通…" : `和${chatWith ?? "角色"}单独聊`}
          </button>
        )}
      </div>
      {error && (
        <p className="text-[12.5px] text-verm-soft" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
