import { saveOwner } from "@/lib/save-owner";
import {
  addMessage,
  db,
  getSession,
  history,
  touchSession,
} from "@/lib/db";
import { outputLanguage } from "@/lib/browser-model-settings";
import { buildMemoryMessages } from "@/lib/memory";
import {
  buildChatSystem,
  buildStorySystem,
  pickLore,
  toChatMessages,
} from "@/lib/prompts";
import { HONGLOU_SLUG, honglouOpening } from "@/lib/honglou";
import { findStory } from "@/lib/seed";
import { mergeState, parseTurnPayload } from "@/lib/state";
import type { GameState, Msg, SessionRow } from "@/lib/types";
import { wutanReference, wutanReferenceCursor } from "@/lib/wutan-epub";
import { WUTAN_SLUG } from "@/lib/wutan";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type Body = {
  sessionId?: string;
  text?: string;
  regenerate?: boolean;
  outputLang?: string;
  headId?: string | null;
  reply?: string;
  stateResult?: string;
  memory?: string;
};

function turnContext(session: SessionRow, body: Body) {
  const input = typeof body.text === "string" ? body.text.trim().slice(0, 2000) : "";
  const savedState = JSON.parse(session.state_json) as GameState;
  const rows = history(session.id, session.head_id, savedState.edition ? 56 : Infinity);
  if (!body.regenerate) {
    return { input, rows, parentId: session.head_id, state: savedState };
  }
  const index = rows.map((row) => row.role).lastIndexOf("user");
  const previous = index >= 0 ? rows.slice(0, index + 1) : rows.slice(0, 1);
  const snapshot = [...previous].reverse().find((row) => row.state_json)?.state_json ?? session.state_json;
  return {
    input: index >= 0 ? rows[index].content : "",
    rows: previous,
    parentId: previous.at(-1)?.id ?? null,
    state: JSON.parse(snapshot) as GameState,
  };
}

async function requestBody(req: Request): Promise<Body> {
  return (await req.json().catch(() => null)) ?? {};
}

export async function POST(req: Request) {
  const owner = await saveOwner();
  if (owner === undefined) return json({ error: "未登录" }, 401);
  const body = await requestBody(req);
  const session = typeof body.sessionId === "string" && getSession(body.sessionId, owner);
  if (!session) return json({ error: "存档不存在" }, 404);
  const story = findStory(session.story_slug);
  if (!story) return json({ error: "作品不存在" }, 404);
  const isWutan = story.slug === WUTAN_SLUG;
  const savedState = JSON.parse(session.state_json) as GameState;
  if ((isWutan || story.slug === HONGLOU_SLUG) && savedState.ending && !body.regenerate) {
    return json({ error: "这个结局已保存。可以回到此前的场景重选。" }, 409);
  }

  const { input, rows, state } = turnContext(session, body);
  if (!body.regenerate && !input) return json({ error: "请输入行动" }, 400);
  const recent = rows.filter((row) => savedState.edition !== "epub" ||
    !["读下一段", "读下一章"].includes(row.content)).slice(-16);
  const lore = pickLore(story, `${state.place} ${state.time} ${input} ${recent.map((row) => row.content).join(" ")}`);
  const role = story.slug === HONGLOU_SLUG ? honglouOpening(state.playerCharacter) : undefined;
  const promptStory = role ? { ...story, playerRole: `你扮演${role.name}。${role.identity}` } : story;
  const context = {
    story: promptStory,
    state,
    lore,
    memory: session.memory,
    outputLang: outputLanguage(body.outputLang),
  };
  const system = session.mode === "chat" ? buildChatSystem(context) : buildStorySystem(context);
  const previousScriptState = isWutan && !state.sourceCursor && !state.scene
    ? [...rows].reverse().map((row) => row.state_json ? JSON.parse(row.state_json) as GameState : null)
      .find((snapshot) => snapshot?.sourceCursor || snapshot?.scene)
    : undefined;
  const reference = isWutan ? wutanReference(wutanReferenceCursor(previousScriptState ?? state)) : undefined;
  const sourceRules = isWutan ? `

【互动剧本】
以下 EPUB 摘录用于核对人物、地点、道具、修炼和眼前事件。把适用的细节写成你眼前可行动的一幕，用自己的话讲，别逐段复述原文。玩家的真实经历和已造成的后果优先于资料中的原走向；角色会按立场回应，失约、和解、失败、改换盟友都可以发生。没有发生的原著事件不必发生。只推进当前行动带来的一个自然节拍，不跳章，不跳年，除非玩家明确要求。结局应来自此前积累的决定和当前冲突的收束，不能因为原著有某个结局就套用。开局若已写到测验结果，就回应玩家此刻的行动，不重演测验。
${reference ? `【原著参考 · ${reference.title}】\n${reference.text}` : ""}` : "";
  const honglouRules = role ? `

【角色开局与章回依据】
${role.context}

【贾府中的分支】
始终以${role.name}的有限视角叙事。其他角色依礼数、家世、部属、银钱与各自利益行事。玩家可以拒绝、周旋或作出新的安排；用已发生的决定推进关系与后果。只处理此刻的一件具体事情，等玩家影响之后再改变人物去处、承诺或结局。避免替玩家发言、跳过关键对话、直接宣布原著结局。不要把未发生的剧情写成事实。简体中文表述，保留符合时代的称谓，不照搬原著段落。` : "";
  const messages: Msg[] = [{ role: "system", content: system + sourceRules + honglouRules }, ...toChatMessages(recent, 16)];
  if (!body.regenerate) messages.push({ role: "user", content: input });

  return json({
    headId: session.head_id,
    messages,
    interactiveScript: isWutan || Boolean(role),
    referenceBook: isWutan,
    story: promptStory,
    state,
    input,
    memoryMessages: (session.turn + 1) % 12 === 0 ? buildMemoryMessages(rows, session.memory, story.title) : [],
  }, 200);
}

/** Save a completed browser-generated turn against the head it was prepared from. */
export async function PATCH(req: Request) {
  const owner = await saveOwner();
  if (owner === undefined) return json({ error: "未登录" }, 401);
  const body = await requestBody(req);
  const reply = typeof body.reply === "string" ? body.reply.trim() : "";
  if (typeof body.sessionId !== "string" || !reply || reply.length > 24000) {
    return json({ error: "续写内容为空或过长" }, 400);
  }
  const database = db();
  database.exec("BEGIN IMMEDIATE");
  try {
    const session = getSession(body.sessionId, owner);
    if (!session) return json({ error: "存档不存在" }, 404);
    const isWutan = session.story_slug === WUTAN_SLUG;
    const isHonglou = session.story_slug === HONGLOU_SLUG;
    const savedState = JSON.parse(session.state_json) as GameState;
    if ((isWutan || isHonglou) && savedState.ending && !body.regenerate) {
      return json({ error: "这个结局已保存。可以回到此前的场景重选。" }, 409);
    }
    if (session.head_id !== body.headId) {
      return json({ error: "存档已经更新，请刷新后重试" }, 409);
    }
    const context = turnContext(session, body);
    if (!body.regenerate && !context.input) return json({ error: "请输入行动" }, 400);
    let parentId = context.parentId;
    if (!body.regenerate) {
      parentId = addMessage({ sessionId: session.id, parentId, role: "user", content: context.input }).id;
    }
    const parsed = typeof body.stateResult === "string" && body.stateResult.length <= 24000
      ? parseTurnPayload(body.stateResult) : parseTurnPayload("");
    let state = mergeState(context.state, parsed.state);
    const choices = (isWutan || isHonglou) && parsed.ending ? [] : parsed.choices;
    if (isHonglou) state = { ...state, ending: parsed.ending };
    if (isWutan) {
      const previousScriptState = !state.sourceCursor && !state.scene
        ? [...context.rows].reverse().map((row) => row.state_json ? JSON.parse(row.state_json) as GameState : null)
          .find((snapshot) => snapshot?.sourceCursor || snapshot?.scene)
        : undefined;
      const cursor = wutanReferenceCursor(previousScriptState ?? state);
      state = {
        ...state,
        edition: "epub-script",
        alternate: true,
        scene: undefined,
        sourceCursor: (parsed.advanceSource && wutanReference(cursor)?.next) || cursor,
        ending: parsed.ending,
        chapter: parsed.ending ? "故事结局" : undefined,
      };
    }
    const assistant = addMessage({ sessionId: session.id, parentId, role: "assistant", content: reply, choices, state });
    const turn = session.turn + 1;
    touchSession(session.id, owner, {
      head_id: assistant.id,
      turn,
      state_json: JSON.stringify(state),
      memory: turn % 12 === 0 && typeof body.memory === "string" && body.memory.trim()
        ? body.memory.trim().slice(0, 400) : undefined,
    });
    database.exec("COMMIT");
    return json({ messageId: assistant.id }, 200);
  } finally {
    if (database.isTransaction) database.exec("ROLLBACK");
  }
}

function json(obj: unknown, status: number) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
