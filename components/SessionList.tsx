"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Item = {
  id: string;
  title: string;
  turn: number;
  mode: string;
  updatedAt: string;
};

export function SessionList({ sessions }: { sessions: Item[] }) {
  const router = useRouter();
  const [removing, setRemoving] = useState<string | null>(null);

  async function remove(id: string) {
    if (!window.confirm("删除这个存档？对话记录会一起消失。")) return;
    setRemoving(id);
    await fetch(`/api/sessions/${id}`, { method: "DELETE" });
    setRemoving(null);
    router.refresh();
  }

  if (sessions.length === 0) {
    return (
      <p className="mt-3 text-[12.5px] leading-relaxed text-paper-faint">
        还没有存档。点上面的按钮开一局。
      </p>
    );
  }

  return (
    <ul className="mt-3 divide-y divide-[color-mix(in_oklab,var(--color-paper)_8%,transparent)]">
      {sessions.map((s) => (
        <li
          key={s.id}
          className={`group flex items-center gap-2 py-2.5 ${
            removing === s.id ? "opacity-40" : ""
          }`}
        >
          <Link
            href={`/play/${s.id}`}
            className="min-w-0 flex-1 transition-colors hover:text-paper"
          >
            <span className="block truncate text-[13.5px] text-paper-dim group-hover:text-paper">
              {s.title}
            </span>
            <span className="mt-0.5 block text-[11px] tabular-nums text-paper-faint">
              {s.mode === "chat" ? "对话" : "故事"} · 第 {s.turn + 1} 回合 ·{" "}
              {new Date(s.updatedAt).toLocaleString("zh-CN", {
                month: "numeric",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => remove(s.id)}
            aria-label={`删除存档 ${s.title}`}
            className="shrink-0 rounded-sm px-2 py-1 text-[11px] text-paper-faint opacity-0 transition-opacity hover:text-verm-soft focus-visible:opacity-100 group-hover:opacity-100"
          >
            删除
          </button>
        </li>
      ))}
    </ul>
  );
}
