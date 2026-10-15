/**
 * Socionics intertype relations (research/04 §1.2–1.6). The 16×16 table is
 * derived from Model A positions, not hand-typed, so it cannot drift.
 * Socionics is the internal key; MBTI is only an input mapped onto it.
 */

type Fn = "Ne" | "Ni" | "Se" | "Si" | "Te" | "Ti" | "Fe" | "Fi";

export const SOCIONICS_TYPES = {
  ILE: ["Ne", "Ti"],
  SEI: ["Si", "Fe"],
  ESE: ["Fe", "Si"],
  LII: ["Ti", "Ne"],
  EIE: ["Fe", "Ni"],
  LSI: ["Ti", "Se"],
  SLE: ["Se", "Ti"],
  IEI: ["Ni", "Fe"],
  SEE: ["Se", "Fi"],
  ILI: ["Ni", "Te"],
  LIE: ["Te", "Ni"],
  ESI: ["Fi", "Se"],
  LSE: ["Te", "Si"],
  EII: ["Fi", "Ne"],
  IEE: ["Ne", "Fi"],
  SLI: ["Si", "Te"],
} as const satisfies Record<string, readonly [Fn, Fn]>;

export type SocionicsType = keyof typeof SOCIONICS_TYPES;

export type Relation =
  | "identity"
  | "duality"
  | "activation"
  | "mirror"
  | "mirage"
  | "semiDuality"
  | "kindred"
  | "business"
  | "quasiIdentity"
  | "extinguishment"
  | "superEgo"
  | "conflict"
  | "supervisor" // A supervises B
  | "supervisee" // A is supervised by B
  | "benefactor" // A benefits B
  | "beneficiary"; // A benefits from B

const OPPOSITE_ELEMENT: Record<string, string> = { N: "S", S: "N", T: "F", F: "T" };
const flipAttitude = (f: Fn): Fn => `${f[0]}${f[1] === "e" ? "i" : "e"}` as Fn;
const opposite = (f: Fn): Fn => `${OPPOSITE_ELEMENT[f[0]!]}${f[1]}` as Fn;

/** Model A positions 1–8 from leading and creative functions (§1.2). */
export function modelA(t: SocionicsType): Fn[] {
  const [lead, creative] = SOCIONICS_TYPES[t];
  return [
    lead,
    creative,
    opposite(creative),
    opposite(lead),
    flipAttitude(opposite(lead)),
    flipAttitude(opposite(creative)),
    flipAttitude(lead),
    flipAttitude(creative),
  ];
}

// (position of B.lead in A's model, position of B.creative in A's model) → relation of A to B. §1.4
const BY_POSITION: Record<string, Relation> = {
  "1,2": "identity",
  "5,6": "duality",
  "6,5": "activation",
  "2,1": "mirror",
  "7,6": "mirage",
  "5,8": "semiDuality",
  "1,3": "kindred",
  "4,2": "business",
  "8,7": "quasiIdentity",
  "7,8": "extinguishment",
  "4,3": "superEgo",
  "3,4": "conflict",
  "2,4": "supervisee",
  "3,1": "supervisor",
  "6,7": "beneficiary",
  "8,5": "benefactor",
};

export function relation(a: SocionicsType, b: SocionicsType): Relation {
  const m = modelA(a);
  const [lead, creative] = SOCIONICS_TYPES[b];
  const key = `${m.indexOf(lead) + 1},${m.indexOf(creative) + 1}`;
  const r = BY_POSITION[key];
  if (!r) throw new Error(`no relation for ${a}→${b} at ${key}`);
  return r;
}

/** Original Chinese labels (research/04 §4.2 candidates, pending naming review). */
export const RELATION_LABEL: Record<Relation, { name: string; line: string; tough?: true }> = {
  duality: { name: "拼图搭子", line: "你缺的那块，刚好长在 TA 身上" },
  activation: { name: "充电宝互充", line: "见面就上电，久了记得关机" },
  semiDuality: { name: "差半步", line: "懂你的痛，药却总差一味" },
  mirage: { name: "晒太阳搭子", line: "一起发呆最舒服，一起干活最拖" },
  mirror: { name: "对答案", line: "同一道题，你俩永远解法不同" },
  identity: { name: "复制粘贴", line: "一个眼神就懂，连短板都一样" },
  kindred: { name: "同门师兄弟", line: "起点一样，路线天天吵" },
  business: { name: "工位邻居", line: "干活默契，聊心就卡" },
  quasiIdentity: { name: "撞衫不撞魂", line: "看着像，一开口才知道不是" },
  extinguishment: { name: "正负抵消", line: "讨论越久，火越小" },
  superEgo: { name: "远观型敬佩", line: "隔着桌子欣赏，坐近了紧张", tough: true },
  conflict: { name: "天生克星", line: "最难懂的人，也最难忘", tough: true },
  benefactor: { name: "引路人", line: "你总能说到 TA 的点上" },
  beneficiary: { name: "追光者", line: "TA 总能说到你的点上" },
  supervisor: { name: "考官", line: "你一眼就看见 TA 没顾上的地方", tough: true },
  supervisee: { name: "考生", line: "TA 一眼就看见你没顾上的地方", tough: true },
};

export const TOUGH_RELATION_NOTE =
  "这类组合在理论里需要更多磨合，不代表不合适——现实中很多这样的朋友、伴侣相处得很好。";

export const MBTI_TYPES = [
  "INTJ", "INTP", "ENTJ", "ENTP", "INFJ", "INFP", "ENFJ", "ENFP",
  "ISTJ", "ISFJ", "ESTJ", "ESFJ", "ISTP", "ISFP", "ESTP", "ESFP",
] as const;
export type MbtiType = (typeof MBTI_TYPES)[number];

/**
 * MBTI → Socionics (§1.6). Default maps by dominant function, which flips J/P
 * for introverts (INTJ→ILI); `literal` keeps the letters (INTJ→LII).
 */
export function mbtiToSocionics(mbti: MbtiType, mode: "functions" | "literal" = "functions"): SocionicsType {
  const introvert = mbti[0] === "I";
  const jp = introvert && mode === "functions" ? (mbti[3] === "J" ? "P" : "J") : mbti[3];
  const rational = jp === "J";
  const n = mbti[1] === "N";
  const t = mbti[2] === "T";
  // Socionics j types lead with a judging function, p types with a perceiving one.
  const perceiving: Fn = `${n ? "N" : "S"}${introvert === rational ? "e" : "i"}` as Fn;
  const judging: Fn = `${t ? "T" : "F"}${introvert === rational ? "i" : "e"}` as Fn;
  const lead = rational ? judging : perceiving;
  const creative = rational ? perceiving : judging;
  const hit = (Object.keys(SOCIONICS_TYPES) as SocionicsType[]).find(
    (k) => SOCIONICS_TYPES[k][0] === lead && SOCIONICS_TYPES[k][1] === creative,
  );
  if (!hit) throw new Error(`no socionics type for ${mbti}`);
  return hit;
}
