import { AccountButton } from "@/components/AccountButton";
import Link from "next/link";
import { STORIES } from "@/lib/seed";

export function SiteHeader({ active }: { active?: "stories" | "settings" }) {
  return (
    <header className="sticky top-0 z-40 border-b border-[color-mix(in_oklab,var(--color-paper)_10%,transparent)] bg-[color-mix(in_oklab,var(--color-ink)_82%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-8 px-5 sm:px-8">
        <Link href="/" className="group flex items-baseline gap-2.5">
          <span className="font-serif text-[19px] tracking-[0.16em] text-paper">余白</span>
          <span className="hidden text-[11px] tracking-[0.18em] text-paper-faint sm:inline">
            AI 互动小说
          </span>
        </Link>
        <nav className="ml-auto flex items-center gap-1 text-[13px]">
          <Link
            href="/"
            className={`rounded-sm px-3 py-1.5 transition-colors ${
              active === "stories"
                ? "text-paper"
                : "text-paper-dim hover:text-paper"
            }`}
          >
            作品
          </Link>
          <Link
            href="/settings"
            className={`rounded-sm px-3 py-1.5 transition-colors ${
              active === "settings"
                ? "text-paper"
                : "text-paper-dim hover:text-paper"
            }`}
          >
            设置
          </Link>
          <AccountButton />
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-[color-mix(in_oklab,var(--color-paper)_8%,transparent)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-[12px] leading-relaxed text-paper-faint sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>故事由你参与生成，内容不代表本站立场。</p>
        <p className="flex items-center gap-4">
          <span>{STORIES.length} 个世界</span>
          <Link href="/settings" className="underline-offset-4 hover:text-paper-dim hover:underline">
            模型设置
          </Link>
        </p>
      </div>
    </footer>
  );
}
