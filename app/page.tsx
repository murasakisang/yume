import { pageSaveOwner } from "@/lib/save-owner";
import Link from "next/link";
import Image from "next/image";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { listSessions } from "@/lib/db";
import { STORIES } from "@/lib/seed";
import type { Story } from "@/lib/types";

export const dynamic = "force-dynamic";

function StoryCard({ story, index }: { story: Story; index: number }) {
  return (
    <Link
      href={`/s/${story.slug}`}
      className="group relative flex flex-col focus-visible:outline-none"
    >
      <div
        className="art-panel relative aspect-[16/10] w-full rounded-sm ring-1 ring-inset ring-[color-mix(in_oklab,var(--color-paper)_10%,transparent)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1"
        style={{
          backgroundImage: `radial-gradient(110% 70% at 18% 4%, ${story.art.via} 0%, transparent 62%), linear-gradient(155deg, ${story.art.from} 0%, ${story.art.to} 100%)`,
        }}
      >
        {story.cover ? (
          <Image src={story.cover.src} alt={story.cover.alt} fill unoptimized className="object-cover object-[center_43%]" />
        ) : (
          <>
            <span className="art-fog" aria-hidden />
            <span className="glyph pointer-events-none absolute -top-2 right-1 text-[6.5rem] opacity-25 sm:text-[8rem]">
              {story.title.slice(0, 1)}
            </span>
          </>
        )}
        <span className="art-shade" aria-hidden />
        {!story.cover && (
          <span className="absolute left-4 top-4 text-[11px] tabular-nums tracking-[0.2em] text-paper-faint">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-4">
          <span className="art-rule mb-2.5" aria-hidden />
          <div className="flex items-end justify-between gap-3">
            <h3 className="art-title font-serif text-[22px] leading-tight tracking-[0.02em] text-paper">
              {story.title}
            </h3>
            <span className="shrink-0 pb-1 text-[11px] text-paper-faint">{story.rating}</span>
          </div>
        </div>
      </div>
      <p className="mt-3 font-serif text-[14.5px] leading-relaxed text-paper-dim transition-colors group-hover:text-paper">
        {story.tagline}
      </p>
      <p className="mt-2 text-[11.5px] tracking-wide text-paper-faint">
        {story.genre.join(" · ")}
      </p>
    </Link>
  );
}

export default async function Home() {
  const recent = listSessions(await pageSaveOwner()).slice(0, 4);
  const first = STORIES[0];

  return (
    <div className="min-h-dvh">
      <SiteHeader active="stories" />

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        <section className="grid gap-10 pt-16 pb-14 sm:pt-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-16">
          <div>
            <h1 className="font-serif text-[2.4rem] leading-[1.28] tracking-[0.01em] text-paper sm:text-[3.1rem]">
              你不需要读完它，
              <br />
              你只要说一句。
            </h1>
            <p className="mt-6 max-w-[34rem] text-[15px] leading-[1.9] text-paper-dim">
              {STORIES.length} 个世界，每个都在等你的第一句话。角色会记住你上次怎么选的，
              也会在你越界时拦住你。没有选项框能装下所有可能——想做什么，直接写。
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href={`/s/${first.slug}`}
                className="btn-primary rounded-sm px-5 py-2.5 text-[14px] font-medium"
              >
                进入《{first.title}》
              </Link>
              <Link
                href="/settings"
                className="rounded-sm border border-[color-mix(in_oklab,var(--color-paper)_16%,transparent)] px-5 py-2.5 text-[14px] text-paper-dim transition-colors hover:border-[color-mix(in_oklab,var(--color-paper)_30%,transparent)] hover:text-paper"
              >
                配置模型
              </Link>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[color-mix(in_oklab,var(--color-paper)_10%,transparent)] pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            {[
              ["有记忆", "长期摘要 + 结构化状态，几十回合后仍记得你欠过谁"],
              ["会拒绝", "角色有自己的目的，不是有求必应的客服"],
              ["能回档", "每一回合都可回退、重写、分叉"],
              ["自带模型", "填自己的 API Key，不绑定任何一家"],
            ].map(([title, desc]) => (
              <div key={title}>
                <dt className="font-serif text-[15px] text-paper">{title}</dt>
                <dd className="mt-1.5 text-[12.5px] leading-relaxed text-paper-faint">
                  {desc}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-t border-[color-mix(in_oklab,var(--color-paper)_10%,transparent)] pt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-[19px] tracking-[0.04em] text-paper">正在连载</h2>
            <span className="text-[12px] text-paper-faint">{STORIES.length} 个世界</span>
          </div>
          <div className="mt-7 grid gap-x-7 gap-y-11 sm:grid-cols-2">
            {STORIES.map((s, i) => (
              <StoryCard key={s.slug} story={s} index={i} />
            ))}
          </div>
        </section>

        {recent.length > 0 && (
          <section className="mt-16 border-t border-[color-mix(in_oklab,var(--color-paper)_10%,transparent)] pt-10">
            <div className="flex items-baseline justify-between">
              <h2 className="font-serif text-[19px] tracking-[0.04em] text-paper">接着上次</h2>
              <span className="text-[12px] text-paper-faint">{recent.length} 个存档</span>
            </div>
            <ul className="mt-4 divide-y divide-[color-mix(in_oklab,var(--color-paper)_8%,transparent)]">
              {recent.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/play/${s.id}`}
                    className="flex items-center justify-between gap-4 py-3.5 transition-colors hover:text-paper"
                  >
                    <span className="flex min-w-0 items-baseline gap-3">
                      <span className="truncate font-serif text-[15px] text-paper">
                        {s.title}
                      </span>
                      <span className="shrink-0 text-[11.5px] text-paper-faint">
                        {s.mode === "chat" ? "对话" : "故事"} · 第 {s.turn + 1} 回合
                      </span>
                    </span>
                    <span className="shrink-0 text-[11.5px] tabular-nums text-paper-faint">
                      {new Date(s.updated_at).toLocaleString("zh-CN", {
                        month: "numeric",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
