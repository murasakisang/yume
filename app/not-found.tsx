import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto flex max-w-2xl flex-col justify-center px-5 pt-24 sm:px-8">
        <p className="font-serif text-[13px] tracking-[0.3em] text-paper-faint">404</p>
        <h1 className="mt-4 font-serif text-[2rem] leading-tight text-paper sm:text-[2.4rem]">
          这一页没有写下去。
        </h1>
        <p className="mt-4 text-[14px] leading-[1.9] text-paper-dim">
          你要找的存档可能被删掉了，或者这个世界的名字记错了。
          回到作品列表，挑一个重新开始——旧的故事不会因为走了弯路就消失。
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn-primary rounded-sm px-5 py-2.5 text-[14px] font-medium">
            回到作品列表
          </Link>
          <Link
            href="/settings"
            className="rounded-sm border border-[color-mix(in_oklab,var(--color-paper)_16%,transparent)] px-5 py-2.5 text-[14px] text-paper-dim transition-colors hover:border-[color-mix(in_oklab,var(--color-paper)_30%,transparent)] hover:text-paper"
          >
            检查模型设置
          </Link>
        </div>
      </main>
    </div>
  );
}
