import { HONGLOU_SLUG } from "@/lib/honglou";
import { saveOwner } from "@/lib/save-owner";
import { NextResponse } from "next/server";
import { deleteSession, getSession, history, touchSession } from "@/lib/db";
import { findStory } from "@/lib/seed";
import type { GameState } from "@/lib/types";
import { savedStoryChoices, visibleWutanMessage, WUTAN_SLUG } from "@/lib/wutan";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const owner = await saveOwner();
  if (owner === undefined) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const session = getSession(id, owner);
  if (!session) return NextResponse.json({ error: "存档不存在" }, { status: 404 });
  const story = findStory(session.story_slug);
  const state = JSON.parse(session.state_json) as GameState;
  const rows = history(id, session.head_id, state.edition ? 32 : Infinity);
  return NextResponse.json({
    session: {
      id: session.id,
      storySlug: session.story_slug,
      mode: session.mode,
      title: session.title,
      turn: session.turn,
      memory: session.memory,
      state,
      headId: session.head_id,
    },
    story,
    messages: rows.filter((message) => session.story_slug !== WUTAN_SLUG || visibleWutanMessage(message)).map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      scene: m.state_json ? (JSON.parse(m.state_json) as GameState).scene : undefined,
      choices: savedStoryChoices(session.story_slug, m),
      createdAt: m.created_at,
    })),
  });
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const owner = await saveOwner();
  if (owner === undefined) return NextResponse.json({ error: "未登录" }, { status: 401 });
  if (!deleteSession(id, owner)) return NextResponse.json({ error: "存档不存在" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

/** Rewind: make an earlier message the end of the current chain. */
export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const owner = await saveOwner();
  if (owner === undefined) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const session = getSession(id, owner);
  if (!session) return NextResponse.json({ error: "存档不存在" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as { headId?: string };
  const rows = history(id, session.head_id);
  const index = rows.findIndex((r) => r.id === body.headId);
  if (index === -1) return NextResponse.json({ error: "找不到这一回合" }, { status: 400 });

  const scripted = session.story_slug === WUTAN_SLUG || session.story_slug === HONGLOU_SLUG;
  if (scripted && rows[index].role !== "assistant") {
    return NextResponse.json({ error: "请选择一段剧情回退" }, { status: 400 });
  }

  // Restore the latest state snapshot at or before the target message.
  let stateJson = session.state_json;
  for (let i = index; i >= 0; i--) {
    if (rows[i].state_json) {
      stateJson = rows[i].state_json!;
      break;
    }
  }

  const nextState = JSON.parse(stateJson) as GameState;
  const leaveAlternate = scripted && !nextState.alternate && (JSON.parse(session.state_json) as GameState).alternate;
  touchSession(id, owner, {
    memory: leaveAlternate ? "" : undefined,
    head_id: rows[index].id,
    turn: scripted ? Math.floor(index / 2) : index + 1,
    state_json: stateJson,
  });
  return NextResponse.json({ ok: true, state: JSON.parse(stateJson) });
}
