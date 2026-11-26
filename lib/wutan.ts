import type { GameState, MessageRow, Story } from "./types";
import { WUTAN_BRANCHES } from "./wutan-branches";
import { WUTAN_CAMPAIGN } from "./wutan-campaign";
import { WUTAN_PLAYABLE } from "./wutan-playable";

export type WutanScene = {
  text: string;
  place: string;
  choices: { label: string; to: string; response?: string; flag?: string; clearFlags?: string[] }[];
  time?: string;
  chapter?: string;
  rank?: string;
  inventory?: string[];
  flags?: string[];
  ending?: string;
};

export const WUTAN_SLUG = "doupocangqiong-wutan";
export const WUTAN_OPENING = "mainline-test";

export const WUTAN_SCENES: Record<string, WutanScene> = {
  ...WUTAN_CAMPAIGN,
  ...WUTAN_BRANCHES,
  ...WUTAN_PLAYABLE,
  [WUTAN_OPENING]: {
    place: "萧家 · 测试广场",
    text: `轮到你的时候，测验碑前还站着几名长老。你把手按上去，碑面浮出三段的结果。负责登记的人低头翻了翻册子，去年的那一栏也是这个数。

台下有人笑出了声。你记得自己第一次成为斗者时，也是在这块碑前。那时那些人挤着上来道喜，倒把通往台阶的路堵得更严实。

薰儿等在台阶下面。她刚测到九段，手上还沾着石碑的灰。她看了看你，往一旁让开半步，陪你走下台阶。`,
    choices: [
      { label: "问薰儿，她有没有注意到斗气消失的时机", to: "mainline-guests", response: "「测验的时候，斗气还在。」你低声告诉薰儿。她回头看了一眼石碑，说下次练功时，可以一起看看斗气究竟是什么时候散掉的。" },
      { label: "去找父亲，把测试结果亲口告诉他", to: "mainline-guests", response: "你把三段的结果原原本本告诉父亲。他把账册合上，问你手心冷不冷，又说有客人要来，请你一起去正厅。" },
    ],
  },
  "mainline-guests": {
    place: "萧家 · 正厅",
    time: "次日 · 白天",
    text: `正厅里只剩末座空着。薰儿挪了挪身旁的椅子，让你坐在她边上。你抬头看见父亲对面坐着一位少女，她身侧的老者衣襟上绣着云岚宗的标记。

老者说她叫纳兰嫣然。你这才把面前的人和从小听过的那门婚约对上号。他打开手边的匣子，一枚聚气散躺在里面。云岚宗愿用这枚丹药作补偿，条件是两家解除婚约。

父亲端着茶盏，没伸手接。纳兰嫣然一直看着你，似乎在等你的答复。`,
    choices: [
      { label: "请纳兰嫣然亲口说，她为什么要退婚", to: "mainline-promise", response: "你把开口的机会留给纳兰嫣然。她说，婚事是长辈订下的，她想自己决定。老者想接话，她伸手按住了匣盖。" },
      { label: "把聚气散推回去，请在场的人听你说完", to: "mainline-promise", response: "你将匣子推回桌子中央。有人想出声劝你，父亲搁下茶盏，让对方等你说完。" },
      { label: "收下聚气散，签字解除婚约", to: "alt-settlement" },
    ],
  },
  "mainline-promise": {
    place: "萧家 · 正厅",
    text: `这门婚事，你如今也愿意了结。你向父亲借了纸笔，亲手写下解除婚约的字据。聚气散还放在桌中央，直到墨迹干了，也没人再提起它。

收笔之后，你和纳兰嫣然约定，三年后由你上云岚宗，与她比试一场。她答应了。她起身时朝萧战行了礼，和来时一样客气。你送到门口，看见父亲仍站在厅中，手里拿着你写的那张纸。

你知道自己有三年。眼下，连今天消失的那点斗气都还没查清楚。`,
    flags: ["与纳兰嫣然立下三年之约"],
    choices: [
      { label: "去后山再练一次，看看斗气从哪里散掉", to: "mainline-ring", response: "你坐在后山那块常用来打坐的石头上，把斗气沿着经脉慢慢转了一遍。和前几回一样，快走到手边时，它就少了一截。" },
      { label: "带着母亲留下的旧戒去后山静一静", to: "mainline-ring", response: "你独自上了后山，把母亲的旧戒从指上取下来。戒面被你戴得发亮，还留着一点体温。" },
    ],
  },
  "mainline-ring": {
    place: "萧家 · 后山",
    time: "傍晚",
    text: `山脚传来萧家收门的响动。你低头去看手里的旧戒，耳边忽然响起一位老者的声音，问你还想不想重新开始修炼。

周围没有脚步声。你将戒指合在掌心，声音也跟着近了一点。老者承认，这三年你的斗气被他借去养住魂魄。如今他醒过来了，你再练出的斗气可以由你自己留下。

一道淡淡的人影在你面前显出来。你有满肚子话想问，他也没有催，只等你先开口。`,
    flags: ["发现旧戒吸收斗气的原因"],
    choices: [
      { label: "先问他，这三年的修为还能不能补回来", to: "mainline-end", response: "老者说，耗掉的斗气没法原样还你。修炼的路还在，先前吃过的亏，他能陪你想办法补回来。" },
      { label: "先问他是谁，又凭什么教你修炼", to: "mainline-end", response: "老者让你叫他药老，说自己做过炼药师。你没急着答应，他也肯等，提出先让你试着练一回。" },
      { label: "先不拜师，把旧戒封存到祠堂", to: "alt-ring-seal" },
    ],
  },
  "mainline-end": {
    place: "萧家 · 后山",
    text: `你再次闭眼运气，细细照看刚才消失斗气的地方。那一小股暖意走到手边，这次还在。你睁开眼，药老靠在石头边上，看你反复弯了弯手指。

山下，萧家已经点亮了灯。白天的三年之约还压在心上，你把旧戒重新戴好，记下了今天第一次留住斗气的感觉。

第一章 · 陨落的天才　完`,
    flags: ["药老现身", "斗气恢复积累"],
    choices: [{ label: "拜药老为师，开始修炼", to: "mainline-apprentice" }],
  },

  // Existing saves still use the original side-story scene IDs.
  "opening": {
    "text": "白天摆在正厅的茶还没撤。你经过窗下时，听见有人在里面说：「三年？用不了三个月。」\n\n后半句被一阵敲锣声盖过去。照规矩，走水要连敲三下。今夜西院的铜锣响了一下，便没了动静。\n\n萧薰儿站在西廊尽头，手里攥着一串钥匙。药库窄窗里透出来的光，把她半边脸照红了。\n\n「守夜人还在里面。」她把钥匙抛给你，目光却越过你的肩膀。「萧炎哥哥，你看墙上。」\n\n一道影子正翻过院墙。那人腋下夹着一本用蓝绳捆好的账册。他的靴底在瓦沿蹬了一下，一封信落下来，正砸在你脚边。\n\n落款用了你的名字。墨迹还是湿的。",
    "place": "萧家 · 西廊",
    "choices": [
      {
        "label": "拿钥匙救人，先问守夜人看见了什么",
        "to": "rescue"
      },
      {
        "label": "让薰儿去叫人，自己追过院墙",
        "to": "chase"
      },
      {
        "label": "带着假信找萧战，请他封住出城的药车",
        "to": "father"
      }
    ]
  },
  "rescue": {
    "text": "锁孔被炭灰堵住。薰儿取来一瓢水泼在门槛上，给你争出片刻。你从架下面拖出守夜人时，他攥着你的袖口，非要把一块木牌塞给你。\n\n「我给采药的开了门，他有这个。」守夜人咳了两声，「他走的时候，问我认不认得你的字。」\n\n火里传来木梁折断的声音。西门外，第一声车铃响了。",
    "place": "萧家 · 药库",
    "choices": [
      {
        "label": "把木牌交给父亲",
        "to": "rescue-1"
      },
      {
        "label": "让薰儿照看守夜人，自己拿木牌去西门",
        "to": "rescue-2"
      }
    ],
    "inventory": ["药车木牌"],
    "flags": [
      "守夜人脱险"
    ]
  },
  "rescue-1": {
    "text": "萧战当夜停了药车，守夜人愿意当面作证。纵火者混在人群里逃走。\n\n结局 · 先保住人\n\n药库外只剩半扇门。守夜人坐在石阶上，捧着薰儿递过去的水：「萧炎少爷，等天亮了，我跟你去见长老。」他喝完那口水，又补了一句：「他来过两回。头一回是白天，云岚宗的人还没走。」\n\n[深夜 · 萧炎住处]\n\n你独自回到房里，正要把旧戒放在灯边，一道声音忽然从戒中传来。\n\n「你刚才运气的时候，第三道经脉走错了。」",
    "place": "萧家 · 萧炎住处",
    "time": "深夜",
    "choices": [],
    "inventory": [
      "药车木牌"
    ],
    "flags": [
      "人证",
      "纵火者逃走"
    ],
    "ending": "先保住人"
  },
  "rescue-2": {
    "text": "车队已经开拔。你看见第三辆车辕上也有同样的刻痕，记住了它驶去的河滩。\n\n结局 · 账在城外\n\n城门在你眼前合上。你记住了车铃声。过了片刻，河边那条黑路上又响起同一个节拍。天一亮你就能追过去，只是这时候，你再也没法当作西院那场火和自己无关。\n\n[深夜 · 萧炎住处]\n\n你独自回到房里，正要把旧戒放在灯边，一道声音忽然从戒中传来。\n\n「你刚才运气的时候，第三道经脉走错了。」",
    "place": "萧家 · 萧炎住处",
    "time": "深夜",
    "choices": [],
    "inventory": [
      "药车木牌"
    ],
    "flags": [
      "人证",
      "河滩线索"
    ],
    "ending": "账在城外"
  },
  "chase": {
    "text": "你翻过墙时，那人已经到了巷口。你催了一口斗气，腿上刚攒起来的力道突然空了，像被谁从经脉里拽走一截。你落地没站稳，旧戒在青石上磕了一声。\n\n前面的人回过头。灯笼照不到脸，只照得见右手缺了半截小指。他将蓝绳一割，把账册往河沟里丢。",
    "place": "萧家 · 院墙外",
    "choices": [
      {
        "label": "扑过去捞账册",
        "to": "chase-1"
      },
      {
        "label": "跟住那个人",
        "to": "chase-2"
      }
    ]
  },
  "chase-1": {
    "text": "大半纸页被浸透，只剩一笔看得清：西门第三辆车今夜多装了两箱。对方逃走。薰儿叫来的人救出了守夜人，但他还没醒。\n\n结局 · 账在城外\n\n西门方向又传来车铃。薰儿叫来的人终于赶到了，你朝他们抬了抬手，目光仍追着那条出城的路。\n\n[深夜 · 萧炎住处]\n\n你独自回到房里，正要把旧戒放在灯边，一道声音忽然从戒中传来。\n\n「你刚才运气的时候，第三道经脉走错了。」",
    "place": "萧家 · 萧炎住处",
    "time": "深夜",
    "choices": [],
    "inventory": [
      "残缺账册"
    ],
    "flags": [
      "第三辆药车",
      "守夜人昏迷"
    ],
    "ending": "账在城外"
  },
  "chase-2": {
    "text": "你看见他钻进一辆药车，给车夫递了个印信。风掀起车帘，下面是从萧家药库出去的箱子。你认出了车夫，却在巷口撞翻了一盏灯，他也看见了你。\n\n结局 · 账在城外\n\n西门方向又传来车铃。薰儿叫来的人终于赶到了，你朝他们抬了抬手，目光仍追着那条出城的路。\n\n[深夜 · 萧炎住处]\n\n你独自回到房里，正要把旧戒放在灯边，一道声音忽然从戒中传来。\n\n「你刚才运气的时候，第三道经脉走错了。」",
    "place": "萧家 · 萧炎住处",
    "time": "深夜",
    "choices": [],
    "inventory": [],
    "flags": [
      "车夫身份",
      "行踪暴露"
    ],
    "ending": "账在城外"
  },
  "father": {
    "text": "萧战把信举到灯下，看了很久。\n\n「这个炎字，你小时候就写歪。倒学得像。」\n\n他没把信递还给你，只让人去救火，又把门关上。「现在封西门，管事们会问萧家出什么事了。你想清楚，要他们先看见什么？」",
    "place": "萧家 · 正厅",
    "choices": [
      {
        "label": "当众封车，当众验货",
        "to": "father-1"
      },
      {
        "label": "放第一辆车行，悄悄扣下第三辆",
        "to": "father-2"
      }
    ],
    "inventory": [
      "假信"
    ]
  },
  "father-1": {
    "text": "多出来的两箱药材全在第三辆车上，箱底压着一张未盖印的调拨单。族人当场听见有人栽赃你，幕后的人也知道这条线暴露了。\n\n结局 · 堂上留名\n\n萧战把调拨单按在白天那张桌子上。几个长老等着他开口，他却把灯移到你面前。「名字是你的。今晚这件事，也由你来说。」刚才还在议论三年之约的人，此刻都望着你。\n\n[深夜 · 萧炎住处]\n\n你独自回到房里，正要把旧戒放在灯边，一道声音忽然从戒中传来。\n\n「你刚才运气的时候，第三道经脉走错了。」",
    "place": "萧家 · 萧炎住处",
    "time": "深夜",
    "choices": [],
    "inventory": [
      "调拨单"
    ],
    "flags": [
      "公开对质"
    ],
    "ending": "堂上留名"
  },
  "father-2": {
    "text": "萧战让管事照旧在门口唱单，自己派人从后院验货。车夫不知道货已经被扣，照常派徒弟出城送信。\n\n结局 · 账在城外\n\n那学徒在城门外换了一盏灯笼，往河滩走。萧战看了你一眼，把那封假信折好，递回你手里。\n\n[深夜 · 萧炎住处]\n\n你独自回到房里，正要把旧戒放在灯边，一道声音忽然从戒中传来。\n\n「你刚才运气的时候，第三道经脉走错了。」",
    "place": "萧家 · 萧炎住处",
    "time": "深夜",
    "choices": [],
    "inventory": [
      "假信"
    ],
    "flags": [
      "送信人的去向"
    ],
    "ending": "账在城外"
  }
};

// Earlier saves retain their scene and choice labels. Their next choice uses
// the expanded chapter instead of the old one-turn summary.
const expandedChapter: Partial<Record<string, string>> = {
  "mainline-apprentice": "practice",
  "mainline-mountains": "mountain-town",
  "mainline-desert": "desert-trace",
  "mainline-alchemy": "alchemy-entry",
  "mainline-duel": "duel-match",
  "mainline-academy": "academy-meet",
  "mainline-heartfire": "heartfire-dark",
  "mainline-yunlan": "yunlan-return",
  "mainline-danta": "danta-city",
  "mainline-rescue": "rescue-gate",
  "mainline-alliance": "alliance-council",
  "mainline-cave": "cave-entrance",
  "mainline-emperor": "emperor-inherit",
  "mainline-finale": "epilogue-return",
};

export function wutanDestination(target: string): string {
  return expandedChapter[target] ?? target;
}

export const WUTAN_STORY: Story = {
  slug: WUTAN_SLUG,
  title: "斗破苍穹 · 斗气大陆",
  tagline: "从乌坦城的测验碑出发，走过三年之约，直到双帝之战。",
  genre: ["玄幻", "原著主线", "互动剧情"],
  rating: "16+",
  art: { from: "#20131b", via: "#75382a", to: "#101017" },
  cover: {
    src: "/story-art/doupocangqiong-comic-cover.jpg",
    alt: "腾讯动漫《斗破苍穹》漫画封面，萧炎挥出一道碧色斗气",
  },
  world: "加玛帝国的乌坦城，萧家靠斗气修行立足。曾经最受瞩目的少年萧炎，三年前突然留不住自己练出的斗气。全篇依据天蚕土豆《斗破苍穹》的主要事件改编。",
  playerRole: "你扮演萧炎。从家族测验开始，可以沿原著走完主线，也可以改变关键决定，走向不同的结局。",
  opening: WUTAN_SCENES[WUTAN_OPENING].text,
  characters: [
    { name: "萧炎", role: "玩家 · 萧家少年", persona: "曾是萧家最年轻的斗者，眼下修为停在三段。随身戴着母亲留下的旧戒。", color: "#bd705b" },
    { name: "萧薰儿", role: "萧炎的青梅竹马", persona: "在族人看轻萧炎时，仍愿意站在他身边。", color: "#8fb19a" },
    { name: "纳兰嫣然", role: "云岚宗弟子", persona: "与萧炎有一桩长辈订下的婚约，随宗门来访，要求解除婚约。", color: "#aea1d2" },
    { name: "萧战", role: "萧家家主 · 父亲", persona: "在家族和宗门之间护着儿子，也肯让他自己说话。", color: "#c5996c" },
    { name: "药老", role: "戒中老者", persona: "寄身旧戒的炼药师，知道萧炎的斗气为何消失。", color: "#9bb4c7" },
  ],
  lore: [],
  modes: ["story"],
};

/** Published chapters can add a continuation to a previously saved scene. */
export function savedStoryChoices(storySlug: string, message: MessageRow): string[] {
  if (storySlug === WUTAN_SLUG && message.state_json) {
    const state = JSON.parse(message.state_json) as GameState;
    const scene = state.alternate ? undefined : WUTAN_SCENES[state.scene ?? "opening"];
    if (scene) return scene.choices.map((choice) => choice.label);
  }
  return message.choices_json ? (JSON.parse(message.choices_json) as string[]) : [];
}

export function visibleWutanMessage(message: MessageRow): boolean {
  return message.role === "user" ? !["读下一段", "读下一章"].includes(message.content)
    : !message.state_json || !(JSON.parse(message.state_json) as GameState).scene?.startsWith("epub:");
}
