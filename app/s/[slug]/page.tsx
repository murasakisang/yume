import { pageSaveOwner } from "@/lib/save-owner";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { StartStory } from "@/components/StartStory";
import { SessionList } from "@/components/SessionList";
import { listSessions } from "@/lib/db";
import { findStory } from "@/lib/seed";
import { HONGLOU_COVER_SOURCE, HONGLOU_OPENINGS, HONGLOU_SLUG, HONGLOU_SOURCE } from "@/lib/honglou";
import { WUTAN_SLUG } from "@/lib/wutan";

export const dynamic = "force-dynamic";

export default async function StoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = findStory(slug);
  if (!story) notFound();
  const sessions = listSessions(await pageSaveOwner(), story.slug);
  const scripted = story.slug === WUTAN_SLUG;
  const honglou = story.slug === HONGLOU_SLUG;

  return (
    <div className="min-h-dvh">
      <SiteHeader active="stories" />

      <main className="mx-auto max-w-5xl px-5 sm:px-8">
        <div
          className="art-panel relative mt-8 aspect-[16/9] w-full rounded-sm ring-1 ring-inset ring-[color-mix(in_oklab,var(--color-paper)_10%,transparent)] sm:aspect-[21/9]"
          style={{
            backgroundImage: `radial-gradient(110% 70% at 20% 0%, ${story.art.via} 0%, transparent 60%), linear-gradient(155deg, ${story.art.from} 0%, ${story.art.to} 100%)`,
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
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] tracking-wide text-paper-faint">
              <span>{story.rating}</span>
              <span aria-hidden>·</span>
              <span>{story.genre.join(" · ")}</span>
            </div>
            <span className="art-rule mb-3 mt-3" aria-hidden />
            <h1 className="art-title mt-2 font-serif text-[2rem] leading-tight tracking-[0.02em] text-paper sm:text-[2.6rem]">
              {story.title}
            </h1>
            <p className="art-title mt-2 max-w-[38rem] font-serif text-[15px] leading-relaxed text-paper-dim">
              {story.tagline}
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-[1.55fr_0.85fr]">
          <div className="space-y-10">
            <section>
              <h2 className="font-serif text-[16px] tracking-[0.06em] text-paper-faint">
                世界观
              </h2>
              <p className="prose-story mt-3 text-[15.5px]">{story.world}</p>
            </section>

            <section>
              <h2 className="font-serif text-[16px] tracking-[0.06em] text-paper-faint">
                你是谁
              </h2>
              <p className="prose-story mt-3 text-[15.5px]">{story.playerRole}</p>
            </section>

            <section>
              <h2 className="font-serif text-[16px] tracking-[0.06em] text-paper-faint">
                在场角色
              </h2>
              <ul className="mt-4 space-y-4">
                {story.characters.map((c) => (
                  <li key={c.name} className="flex gap-3.5">
                    <span
                      aria-hidden
                      className="mt-2 h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    <div>
                      <p className="flex flex-wrap items-baseline gap-x-2.5">
                        <span className="font-serif text-[15.5px] text-paper">{c.name}</span>
                        <span className="text-[11.5px] text-paper-faint">{c.role}</span>
                      </p>
                      <p className="mt-1 text-[13.5px] leading-[1.8] text-paper-dim">
                        {c.persona}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {honglou ? (
              <section className="space-y-3 text-[13.5px] leading-relaxed text-paper-dim">
                <a href={HONGLOU_SOURCE} className="block underline underline-offset-4">章回参考 · 《红楼梦》程甲本</a>
                <a href={HONGLOU_COVER_SOURCE} className="underline underline-offset-4">封面 · 清代孙温绘《大观园图》</a>
              </section>
            ) : scripted ? (
              <section className="space-y-3 text-[13.5px] leading-relaxed text-paper-dim">
                <p>游戏根据这份《斗破苍穹》EPUB 的情节和设定来演。你扮演萧炎，每次选择和自由输入都可以改变后续剧情与结局。</p>
                <a href="https://m.qidian.com/book/1209977/catalog/" className="block underline underline-offset-4">
                  起点中文网 · 原著章节
                </a>
                <a href="https://ac.qq.com/Comic/comicInfo/id/531040" className="underline underline-offset-4">
                  封面来源 · 腾讯动漫《斗破苍穹》
                </a>
              </section>
            ) : <section>
              <h2 className="font-serif text-[16px] tracking-[0.06em] text-paper-faint">
                设定集
              </h2>
              <ul className="mt-3 space-y-3">
                {story.lore.map((l) => (
                  <li key={l.key}>
                    <p className="text-[12px] text-paper-faint">
                      触发词：{l.triggers.join("、")}
                    </p>
                    <p className="mt-1 text-[13.5px] leading-[1.8] text-paper-dim">{l.text}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11.5px] text-paper-faint">
                提到这些词时，相关设定会一并交给模型，避免它自己现编。
              </p>
            </section>}
          </div>

          <aside className={`${scripted || honglou ? "order-first lg:order-none" : ""} lg:sticky lg:top-20 lg:self-start`}>
            <div className="border-t border-[color-mix(in_oklab,var(--color-paper)_12%,transparent)] pt-6">
              <StartStory
                slug={story.slug}
                modes={story.modes}
                chatWith={story.chatWith}
                roles={honglou ? HONGLOU_OPENINGS.map(({ id, name, scene }) => ({ id, name, scene })) : undefined}
              />
              <p className="mt-3 text-[11.5px] leading-relaxed text-paper-faint">
                {scripted || honglou ? "默认用本站免费通道续写，也可以在设置里换成自己的模型。剧情与选择会自动保存。" : "每次开始都会新建一个存档，旧存档不会丢。"}
              </p>
            </div>

            <div className="mt-9">
              <h2 className="font-serif text-[15px] tracking-[0.06em] text-paper">
                你的存档
                <span className="ml-2 text-[11.5px] font-normal text-paper-faint">
                  {sessions.length}
                </span>
              </h2>
              <SessionList
                sessions={sessions.map((s) => ({
                  id: s.id,
                  title: s.title,
                  turn: s.turn,
                  mode: s.mode,
                  updatedAt: s.updated_at,
                }))}
              />
            </div>

            <Link
              href="/"
              className="mt-9 inline-block text-[12.5px] text-paper-faint underline-offset-4 hover:text-paper-dim hover:underline"
            >
              ← 全部作品
            </Link>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
