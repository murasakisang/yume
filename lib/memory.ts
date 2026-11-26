import { summarizeMessages } from "./prompts";
import type { MessageRow, Msg } from "./types";

export function buildMemoryMessages(rows: MessageRow[], previous: string, title: string): Msg[] {
  const older = rows.slice(0, Math.max(0, rows.length - 14));
  if (older.length < 8) return [];
  const transcript = summarizeMessages(older).slice(-6000);
  return [
    {
      role: "system",
      content: `你在维护互动小说《${title}》的长期记忆。把「旧摘要」和「新增片段」合并成一份不超过 400 字的中文记忆。


保留会影响后文的事实：人物关系的变化、承诺、秘密、玩家做过的关键选择、未解决的悬念。
陈述句，按人物和线索分组，不要写评论或心理分析。
要重复原文措辞，不要写"玩家表示"这类空话。
接输出记忆正文，不要标题、不要 JSON。`,
    },
    {
      role: "user",
      content: `【旧摘要】\n${previous || "（无）"}\n\n【新增片段】\n${transcript}`,
    },
  ];
}
