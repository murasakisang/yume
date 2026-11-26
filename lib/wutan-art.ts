type Panel = {
  src: string;
  alt: string;
  width: number;
  height: number;
  issue: number;
};

export const WUTAN_PANELS: Partial<Record<string, Panel>> = {
  "mainline-test": {
    src: "/story-art/doupocangqiong-xiao-test.webp",
    alt: "萧薰儿将手伸向测验碑，斗气在掌边亮起",
    width: 1050,
    height: 615,
    issue: 1,
  },
  "mainline-guests": {
    src: "/story-art/doupocangqiong-nalan-visit.webp",
    alt: "粉色长发的纳兰嫣然在萧家正厅表明来意",
    width: 1033,
    height: 1000,
    issue: 2,
  },
  "mainline-promise": {
    src: "/story-art/doupocangqiong-three-year-promise.webp",
    alt: "萧炎和纳兰嫣然对视，立下三年之约",
    width: 1050,
    height: 514,
    issue: 2,
  },
  "mainline-ring": {
    src: "/story-art/doupocangqiong-yao-emerges.webp",
    alt: "白发药老在蓝色斗气中现身，萧炎抬头望着他",
    width: 476,
    height: 1000,
    issue: 3,
  },
};
