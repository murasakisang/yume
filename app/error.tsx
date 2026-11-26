"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-5 sm:px-8">
      <p className="font-serif text-[13px] tracking-[0.3em] text-paper-faint">出错</p>
      <h1 className="mt-4 font-serif text-[1.9rem] leading-tight text-paper">
        这一页卡住了。
      </h1>
      <p className="mt-4 text-[14px] leading-[1.9] text-paper-dim">
        大概是模型那头没接上，或者服务刚重启。你的存档还在，重试一次通常就好。
      </p>
      <p className="mt-3 max-w-[42ch] break-words rounded-sm border border-[color-mix(in_oklab,var(--color-paper)_10%,transparent)] px-3 py-2 text-[12px] leading-relaxed text-paper-faint">
        {error.message || "未知错误"}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="btn-primary rounded-sm px-5 py-2.5 text-[14px] font-medium"
        >
          重试
        </button>
        <Link
          href="/"
          className="rounded-sm border border-[color-mix(in_oklab,var(--color-paper)_16%,transparent)] px-5 py-2.5 text-[14px] text-paper-dim transition-colors hover:text-paper"
        >
          回到作品列表
        </Link>
      </div>
    </div>
  );
}
