import { saveOwner } from "@/lib/save-owner";
import { NextResponse } from "next/server";
import { addMessage, createSession, listSessions, touchSession } from "@/lib/db";
import { HONGLOU_SLUG, honglouOpening } from "@/lib/honglou";
import { findStory } from "@/lib/seed";
import { INITIAL_STATES } from "@/lib/initial";
import { emptyState } from "@/lib/state";
import type { Mode } from "@/lib/types";
import { WUTAN_EPUB_OPENING } from "@/lib/wutan-epub";
import { WUTAN_OPENING, WUTAN_SCENES, WUTAN_SLUG } from "@/lib/wutan";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const owner = await saveOwner();
  if (owner === undefined) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const slug = new URL(req.url).searchParams.get("slug") ?? undefined;
  const rows = listSessions(owner, slug);
  return NextResponse.json({
    sessions: rows.map((s) => ({
      id: s.id,
      storySlug: s.story_slug,
      mode: s.mode,
      title: s.title,
      turn: s.turn,
      updatedAt: s.updated_at,
    })),
  });
}

export async function POST(req: Request) {
  const owner = await saveOwner();
  if (owner === undefined) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    slug?: string;
    mode?: Mode;
    character?: string;
  };
  const story = findStory(body.slug ?? "");
  if (!story) return NextResponse.json({ error: "作品不存在" }, { status: 404 });
  const mode: Mode = body.mode === "chat" && story.modes.includes("chat") ? "chat" : "story";
  const openingRole = story.slug === HONGLOU_SLUG ? honglouOpening(body.character) : undefined;
  if (story.slug === HONGLOU_SLUG && !openingRole) {
    return NextResponse.json({ error: "请选择一个角色再开始。" }, { status: 400 });
  }
  const state = openingRole
    ? emptyState({ ...openingRole.state, playerCharacter: openingRole.id, chapter: openingRole.scene })
    : emptyState(INITIAL_STATES[story.slug]);
  if (story.slug === WUTAN_SLUG) {
    state.edition = "epub-script";
    state.sourceCursor = WUTAN_EPUB_OPENING;
    state.chapter = "萧家测验";
  }
  const title = openingRole ? `${openingRole.name} · ${openingRole.scene}`
    : mode === "chat" ? `${story.chatWith} · 对话` : story.title;
  const session = createSession({
    storySlug: story.slug,
    owner,
    mode,
    title,
    state,
  });

  // The opening scene is authored, not generated: it starts every save in the
  // same place, and the model continues from it.
  const opening =
    mode === "chat"
      ? story.chatOpening ??
        `${story.chatWith ?? ""}看了你一眼，等你先开口。`
      : openingRole?.opening ?? story.opening;
  const first = addMessage({
    sessionId: session.id,
    parentId: null,
    role: "assistant",
    content: opening,
    choices: openingRole?.choices ?? (story.slug === WUTAN_SLUG ? WUTAN_SCENES[WUTAN_OPENING] : undefined)?.choices.map((choice) => choice.label),
    state,
  });
  touchSession(session.id, owner, { head_id: first.id });

  return NextResponse.json({ id: session.id });
}
