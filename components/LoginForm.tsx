"use client";

import { useState } from "react";

export function LoginForm({ next }: { next: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const password = new FormData(e.currentTarget).get("password");
    if (typeof password !== "string" || !password.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (res.status === 401 && data?.error === "密码不对") {
        throw new Error("密码不对");
      }
      if (!res.ok || !data?.ok) {
        throw new Error("登录服务暂时无法响应，请重试。");
      }
      window.location.replace(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败");
      setBusy(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} className="mt-9 space-y-4">
      <div>
        <label
          htmlFor="password"
          className="text-[12px] tracking-[0.08em] text-paper-faint"
        >
          访问密码
        </label>
        <input
          id="password"
          type="password"
          name="password"
          required
          autoFocus
          autoComplete="current-password"
          inputMode="numeric"
          placeholder="六位数字"
          className="mt-2 w-full rounded-sm border border-[color-mix(in_oklab,var(--color-paper)_16%,transparent)] bg-ink-2/70 px-3.5 py-2.5 text-[15px] tracking-[0.2em] text-paper placeholder:tracking-normal placeholder:text-paper-faint focus:border-[color-mix(in_oklab,var(--color-verm)_55%,transparent)] focus:outline-none"
        />
      </div>

      {error && (
        <p role="alert" className="text-[12.5px] text-verm-soft">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="btn-primary w-full rounded-sm py-2.5 text-[14px] font-medium"
      >
        {busy ? "正在开门…" : "进去"}
      </button>

      <p className="text-[11.5px] leading-relaxed text-paper-faint">
        现在还只是个临时门禁，登录状态会保留 30 天。正式账号系统接好后会换成邮箱或第三方登录。
      </p>
    </form>
  );
}
