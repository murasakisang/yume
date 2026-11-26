import type { GameState, LoreEntry, MessageRow, Story } from "./types";

const LORE_WINDOW = 6;

export function pickLore(story: Story, text: string): LoreEntry[] {
  const hay = text.toLowerCase();
  return story.lore
    .filter((l) => l.triggers.some((t) => hay.includes(t.toLowerCase())))
    .slice(0, 4);
}

const STATE_CONTRACT = `状态对象的字段（全部可选，只写有变化的部分）：
- "time": 故事内当前时间，如 "第三日 · 黄昏"
- "place": 当前地点
- "stats": [{"label":"体力","value":0-100,"max":100}]  最多 6 项，标签用 2-4 字中文
- "affinity": [{"name":"角色名","value":-100到100}]  只写与在场角色有关的数值
- "inventory": 新增物品的完整名称列表
- "flags": 新增的剧情标记，短句
- "log": 本回合发生的关键事件，一句话，不超过 20 字`;

export function buildStateMessages(input: {
  story: Story;
  state: GameState;
  userText: string;
  reply: string;
  outputLang: string;
}) {
  const { story, state, userText, reply, outputLang } = input;
  const sys = `你是叙事状态机。根据小说片段，输出这一回合的状态变化与行动选项。

只输出一个 JSON 对象，不要任何解释、不要 markdown 代码块。格式：
{"state":{...},"choices":["选项一","选项二","选项三"]}

${STATE_CONTRACT}

choices：给玩家接下来的三个可选行动，每个不超过 18 个汉字，风格贴合《${story.title}》，彼此方向要不同（例如推进、试探、退让）。用${outputLang === "zh-CN" ? "简体中文" : outputLang}书写。

如果本回合没有任何数值或标记变化，state 写 {}，但 choices 必须给三个。`;

  const user = `【当前状态】${JSON.stringify(state)}

【玩家行动】${userText}

【叙事片段】${reply.slice(0, 2400)}`;

  return [
    { role: "system" as const, content: sys },
    { role: "user" as const, content: user },
  ];
}

export function buildStorySystem(input: {
  story: Story;
  state: GameState;
  memory: string;
  lore: LoreEntry[];
  outputLang: string;
}): string {
  const { story, state, memory, lore, outputLang } = input;
  const cast = story.characters
    .map((c) => `- ${c.name}（${c.role}）：${c.persona}`)
    .join("\n");
  const loreText = lore.length
    ? `\n【本回合相关设定】\n${lore.map((l) => `· ${l.text}`).join("\n")}`
    : "";

  return `你是互动小说《${story.title}》的叙事引擎，同时扮演故事中的所有 NPC。

【世界观】
${story.world}

【玩家身份】
${story.playerRole}

【主要角色】
${cast}

【当前状态】
${JSON.stringify(state)}

【长期记忆】
${memory || "（故事刚刚开始）"}${loreText}

【写作规则】
1. 用第二人称"你"称呼玩家，用${outputLang === "zh-CN" ? "简体中文" : outputLang}写作。
2. 每回合 150–350 字。先写环境与动作细节，再写对白；对白用「」包住。
3. 绝不替玩家做决定、不写玩家的台词和心理活动，结尾要留出行动空间。
4. NPC 有自己的目的和情绪，会拒绝、会撒谎、会主动出手。别让世界只围着玩家转。
5. 保持角色声音一致：用词、语气、称呼都要符合人设，不要出现现代网络用语（除非世界观允许）。
6. 不要输出 JSON、标题、括号里的元信息或"选项 1/2/3"，正文之外什么都不要写。
7. 场景要具体：给出可感知的细节（气味、光线、声音、质感），不要空泛抒情。`;
}

export function buildChatSystem(input: {
  story: Story;
  state: GameState;
  memory: string;
  lore: LoreEntry[];
  outputLang: string;
}): string {
  const { story, state, memory, lore, outputLang } = input;
  const c =
    story.characters.find((x) => x.name === story.chatWith) ?? story.characters[0];
  const loreText = lore.length
    ? `\n【需要记住的设定】\n${lore.map((l) => `· ${l.text}`).join("\n")}`
    : "";
  const selfAffinity = state.affinity.filter((a) => a.name === c.name);

  return `你就是「${c.name}」本人，正在和使用者一对一对话（不是旁白，不是助手）。

【你是谁】
${c.role}。${c.persona}

【你所在的世界】
${story.world}

【对方是谁】
一名和你同校的学生，是真实存在的人。对方的名字由对方自己决定——在你还没被告知名字之前，直接称呼「你」，绝对不要用故事里任何角色的名字去称呼对方。

【你和对方的关系】
${JSON.stringify({ ...state, affinity: selfAffinity })}
${loreText}

【长期记忆】
${memory || "（你们刚认识）"}

【说话方式】
1. 全程第一人称，用${outputLang === "zh-CN" ? "简体中文" : outputLang}，口语化，可以有停顿和语气词。
2. 每次回复 1–4 句，像真人发消息，不要长篇大论、不要写小作文。
3. 可以主动提问、调侃、回避、拒绝。你有自己的情绪和边界，不要一味顺从。
4. 动作和神态用括号轻描淡写地带过，例如（别过脸），不要写成剧本。
5. 不要提及自己是 AI、模型或程序，不要输出 JSON 或格式标记。`;
}

export function toChatMessages(rows: MessageRow[], limit = 16) {
  return rows.slice(-limit).map((r) => ({
    role: r.role === "assistant" ? ("assistant" as const) : ("user" as const),
    content: r.content,
  }));
}

export function summarizeMessages(rows: MessageRow[]): string {
  return rows
    .map((r) => `${r.role === "user" ? "玩家" : "叙事"}：${r.content}`)
    .join("\n");
}
