/** URL state for the main loop. Links carry everything, so invites work without an account. */
import { WORKS } from "./catalog";
import type { Scene } from "./catalog";
import type { MbtiType } from "./socionics";

export const SCENES: { id: Scene; label: string }[] = [
  { id: "friend", label: "朋友" },
  { id: "crush", label: "暧昧" },
  { id: "partner", label: "恋人" },
  { id: "work", label: "搭档" },
  { id: "game", label: "队友" },
  { id: "family", label: "家人" },
];

export const isMbti = (v: unknown): v is MbtiType => typeof v === "string" && /^[EI][NS][TF][JP]$/.test(v);
export const isScene = (v: unknown): v is Scene => SCENES.some((s) => s.id === v);

/** Favourite works as short indexes into WORKS ("0.3.7"). */
export const encodeWorks = (ids: string[]) => ids.map((id) => WORKS.findIndex((w) => w.id === id)).filter((i) => i >= 0).join(".");
export const decodeWorks = (raw: string | null | undefined) =>
  (raw ?? "").split(".").map(Number).filter((i) => Number.isInteger(i) && WORKS[i]).map((i) => WORKS[i]!.id);

export interface Person {
  t: MbtiType;
  w: string[];
}

/** Oddo form: introverts are the cloud head, extraverts the butter one. */
export const formFor = (t: MbtiType): "cloud" | "butter" => (t[0] === "I" ? "cloud" : "butter");

export const LETTERS: { axis: string; options: [{ k: string; label: string; hint: string }, { k: string; label: string; hint: string }] }[] = [
  { axis: "能量", options: [{ k: "E", label: "E 外向", hint: "人多了更有电" }, { k: "I", label: "I 内向", hint: "独处才能充电" }] },
  { axis: "信息", options: [{ k: "S", label: "S 实感", hint: "先看具体事实" }, { k: "N", label: "N 直觉", hint: "先想可能性" }] },
  { axis: "判断", options: [{ k: "T", label: "T 思考", hint: "先讲道理" }, { k: "F", label: "F 情感", hint: "先顾感受" }] },
  { axis: "生活", options: [{ k: "J", label: "J 计划", hint: "喜欢定下来" }, { k: "P", label: "P 随性", hint: "喜欢留余地" }] },
];
