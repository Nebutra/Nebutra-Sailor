/**
 * The pair questionnaire. Eight observation dimensions from PRD §13; every
 * option carries a lean on its dimension's axis so two people's answers can be
 * compared with evidence (PRD §15.2: "解释有依据").
 */

export type DimensionId =
  | "values"
  | "rhythm"
  | "emotion"
  | "conflict"
  | "boundary"
  | "play"
  | "reciprocity"
  | "trust";

export type SceneId = "friend" | "crush" | "partner" | "work" | "game" | "family";

export interface Scene {
  id: SceneId;
  label: string;
  /** How the pair is referred to in copy: "你们这对朋友". */
  noun: string;
}

export const SCENES: Scene[] = [
  { id: "friend", label: "朋友 / 闺蜜", noun: "朋友" },
  { id: "crush", label: "暧昧", noun: "暧昧对象" },
  { id: "partner", label: "恋人", noun: "恋人" },
  { id: "work", label: "同事 / 搭档", noun: "搭档" },
  { id: "game", label: "游戏队友", noun: "队友" },
  { id: "family", label: "家人", noun: "家人" },
];

export interface Option {
  text: string;
  /** Position on the dimension's axis, -1 … 1. */
  lean: number;
  /** First-person summary used when this answer is quoted as evidence. */
  says: string;
}

export interface Question {
  dimension: DimensionId;
  text: string;
  options: Option[];
}

export interface Dimension {
  id: DimensionId;
  label: string;
  /** Axis poles: lean -1 → low, +1 → high. */
  low: string;
  high: string;
  /** Questions to talk about when the pair differs here (PRD §16 对话引导). */
  talk: string[];
}

export const DIMENSIONS: Record<DimensionId, Dimension> = {
  values: {
    id: "values",
    label: "价值和目标",
    low: "想保持开放",
    high: "想尽快确定",
    talk: ["我们这段关系里，你最想守住的一件事是什么？", "一年后你希望我们是什么样子？"],
  },
  rhythm: {
    id: "rhythm",
    label: "互动节奏",
    low: "隔几天集中聊",
    high: "每天分享碎片",
    talk: ["多久不联系，你会开始在意？", "你最舒服的聊天频率是怎样的？"],
  },
  emotion: {
    id: "emotion",
    label: "情绪表达",
    low: "先讲事实",
    high: "先要被理解",
    talk: ["你难过的时候，最希望我先做什么？", "哪句话最能让你觉得被接住？"],
  },
  conflict: {
    id: "conflict",
    label: "冲突与修复",
    low: "先冷静一下",
    high: "马上说清楚",
    talk: ["吵架时，你希望先冷静多久？", "和好时，你更需要一句道歉还是一个行动？"],
  },
  boundary: {
    id: "boundary",
    label: "边界和自主",
    low: "需要很多私人空间",
    high: "喜欢紧密报备",
    talk: ["哪些事你希望我不要过问？", "我们的合照，你愿意被发到哪里？"],
  },
  play: {
    id: "play",
    label: "兴趣与玩乐",
    low: "安静陪伴",
    high: "互怼冒险",
    talk: ["什么样的玩笑会让你突然不开心？", "最想一起尝试的一件新鲜事是什么？"],
  },
  reciprocity: {
    id: "reciprocity",
    label: "互惠与投入",
    low: "习惯被安排",
    high: "习惯主动推进",
    talk: ["你觉得我们之间谁更常主动？这样你舒服吗？", "下次见面，换谁来安排？"],
  },
  trust: {
    id: "trust",
    label: "信任与安全",
    low: "慢慢建立信任",
    high: "很快交出信任",
    talk: ["有什么事，你希望我永远对你说实话？", "你说「不」的时候，希望我怎么回应？"],
  },
};

export const QUESTIONS: Question[] = [
  {
    dimension: "rhythm",
    text: "收到 TA 的消息，最让你舒服的节奏是？",
    options: [
      { text: "随时分享，吃到好吃的也要说", lean: 1, says: "希望每天分享生活碎片" },
      { text: "想到再聊，不用每天", lean: 0, says: "想到再聊，不需要每天" },
      { text: "隔几天集中聊一次就很好", lean: -1, says: "两三天集中聊一次最舒服" },
    ],
  },
  {
    dimension: "rhythm",
    text: "周末突然空出一整天，你会？",
    options: [
      { text: "马上约人出门", lean: 1, says: "空闲时想马上约人" },
      { text: "看心情，可能约也可能宅", lean: 0, says: "空闲时看心情决定" },
      { text: "终于可以一个人充电", lean: -1, says: "空闲时更想一个人充电" },
    ],
  },
  {
    dimension: "emotion",
    text: "你心情很差的时候，最希望 TA",
    options: [
      { text: "先抱抱我，别急着讲道理", lean: 1, says: "难过时先希望被理解" },
      { text: "陪着就好，不用说话", lean: 0, says: "难过时希望有人安静陪着" },
      { text: "帮我理清到底发生了什么", lean: -1, says: "难过时先想把事情理清楚" },
    ],
  },
  {
    dimension: "conflict",
    text: "你们闹别扭了，你通常",
    options: [
      { text: "当场说开，不想过夜", lean: 1, says: "有矛盾想当场说开" },
      { text: "冷静一会儿再找对方", lean: 0, says: "有矛盾先冷静一会儿再谈" },
      { text: "需要好几天才想开口", lean: -1, says: "有矛盾需要几天才愿意谈" },
    ],
  },
  {
    dimension: "conflict",
    text: "说错话之后，你更习惯",
    options: [
      { text: "直接说对不起", lean: 1, says: "习惯直接道歉" },
      { text: "用行动弥补，比如请吃饭", lean: 0, says: "习惯用行动弥补" },
      { text: "等气氛自然过去", lean: -1, says: "习惯等气氛自然过去" },
    ],
  },
  {
    dimension: "boundary",
    text: "TA 想看你的手机聊天记录",
    options: [
      { text: "随便看，没什么好藏", lean: 1, says: "不介意对方看手机" },
      { text: "看情况，最好先问我", lean: 0, says: "看手机前希望先问一声" },
      { text: "不行，那是我的空间", lean: -1, says: "手机是自己的私人空间" },
    ],
  },
  {
    dimension: "boundary",
    text: "你们的合照，你愿意",
    options: [
      { text: "发朋友圈，大大方方", lean: 1, says: "愿意公开发合照" },
      { text: "发给几个好友看看", lean: 0, says: "合照只给少数人看" },
      { text: "自己留着就好", lean: -1, says: "合照更想自己留着" },
    ],
  },
  {
    dimension: "play",
    text: "你们之间最舒服的相处是",
    options: [
      { text: "互怼、开玩笑、一起冒险", lean: 1, says: "喜欢互怼和一起冒险" },
      { text: "一起做件事，各玩各的也行", lean: 0, says: "喜欢一起做事但不黏" },
      { text: "安安静静待在一起", lean: -1, says: "喜欢安静地陪伴" },
    ],
  },
  {
    dimension: "reciprocity",
    text: "约饭这件事，通常是",
    options: [
      { text: "我来定时间和地点", lean: 1, says: "约饭通常是自己安排" },
      { text: "我们轮流来", lean: 0, says: "希望轮流安排" },
      { text: "等 TA 来约我", lean: -1, says: "约饭通常等对方来约" },
    ],
  },
  {
    dimension: "values",
    text: "对这段关系，你现在更想",
    options: [
      { text: "早点说清楚我们是什么", lean: 1, says: "想早点确认关系是什么" },
      { text: "顺其自然，慢慢看", lean: 0, says: "想顺其自然慢慢看" },
      { text: "保持轻松，不急着定义", lean: -1, says: "不急着给关系下定义" },
    ],
  },
  {
    dimension: "trust",
    text: "一个秘密，你多久才愿意告诉 TA？",
    options: [
      { text: "很快，信了就说", lean: 1, says: "信任来得很快" },
      { text: "看 TA 怎么对待别人的秘密", lean: 0, says: "会先观察再决定信任" },
      { text: "要很久，信任得慢慢攒", lean: -1, says: "信任需要很久慢慢攒" },
    ],
  },
  {
    dimension: "trust",
    text: "你说「不」的时候，最希望 TA",
    options: [
      { text: "直接接受，不追问", lean: 1, says: "希望拒绝被直接接受" },
      { text: "问一句原因就好", lean: 0, says: "希望拒绝时对方只问一句原因" },
      { text: "多哄哄我，我可能会改主意", lean: -1, says: "拒绝时其实希望被多哄哄" },
    ],
  },
];

/** Answers travel as one digit per question ("021…"); -1 = unanswered. */
export function encodeAnswers(answers: number[]): string {
  return answers.map((a) => (a < 0 ? "x" : String(a))).join("");
}

export function decodeAnswers(raw: string | null | undefined): number[] | null {
  if (!raw || raw.length !== QUESTIONS.length) return null;
  const out: number[] = [];
  for (const [i, ch] of [...raw].entries()) {
    const n = Number(ch);
    const q = QUESTIONS[i];
    if (!q || !Number.isInteger(n) || n < 0 || n >= q.options.length) return null;
    out.push(n);
  }
  return out;
}

export function isScene(v: string | null | undefined): v is SceneId {
  return SCENES.some((s) => s.id === v);
}

export function sceneOf(id: SceneId): Scene {
  return SCENES.find((s) => s.id === id) ?? SCENES[0]!;
}
