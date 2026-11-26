import type { GameState } from "./types";
import { WUTAN_OPENING, WUTAN_SLUG } from "./wutan";

/** Opening state per story: what the player already has before turn one. */
export const INITIAL_STATES: Record<string, GameState> = {
  [WUTAN_SLUG]: {
    scene: WUTAN_OPENING,
    chapter: "第一章 · 陨落的天才",
    rank: "斗之气三段",
    time: "白天",
    place: "萧家 · 测试广场",
    stats: [{ label: "斗之气", value: 3, max: 10 }],
    affinity: [],
    inventory: ["随身旧戒"],
    flags: [],
    log: [],
  },
  "mist-academy": {
    time: "第二日 · 下午",
    place: "高三（7）班教室",
    stats: [
      { label: "体力", value: 66, max: 100 },
      { label: "理智", value: 48, max: 100 },
    ],
    affinity: [
      { name: "沈青禾", value: 5 },
      { name: "陆知返", value: 0 },
    ],
    inventory: ["打印好的讣告", "学生证"],
    flags: ["抽屉里的讣告", "记不起上个月"],
    log: ["雾漫进走廊"],
  },
  "long-night": {
    time: "第一日 · 亥时",
    place: "镇北将军府 · 正堂",
    stats: [
      { label: "伤势", value: 12, max: 100 },
      { label: "威望", value: 30, max: 100 },
    ],
    affinity: [
      { name: "谢无咎", value: -5 },
      { name: "阿翎", value: 20 },
      { name: "萧叙", value: -15 },
    ],
    inventory: ["半枚虎符", "先将军的头盔"],
    flags: ["赐婚圣旨已下", "兄长被诬通敌"],
    log: ["传旨太监离去"],
  },
  "seventh-confession": {
    time: "九月 · 午休",
    place: "高二（3）班教室",
    stats: [
      { label: "体力", value: 58, max: 100 },
      { label: "心动", value: 62, max: 100 },
    ],
    affinity: [
      { name: "祈临", value: 22 },
      { name: "江晚", value: 35 },
    ],
    inventory: ["第七张纸条", "被擦过的便当盒"],
    flags: ["前六次告白被重置", "门禁系统上线"],
    log: ["第七次告白前"],
  },
  "echo-protocol": {
    time: "凌晨 · 换班前",
    place: "城南地下诊所",
    stats: [
      { label: "精神", value: 54, max: 100 },
      { label: "信用点", value: 120, max: 999 },
    ],
    affinity: [
      { name: "镜七", value: -30 },
      { name: "老赵", value: 40 },
    ],
    inventory: ["示波器", "最后一块净化滤芯"],
    flags: ["市场上出现你的残响包", "挂钟时间在倒退"],
    log: ["示波器收到自己的呼吸声"],
  },
};
