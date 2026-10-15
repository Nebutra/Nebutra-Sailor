/**
 * Turns answers into a personal card and a pair report. Every statement is
 * traceable to an answer (PRD §15.2 证据分级 / 解释有依据); nothing here infers
 * what the other person feels.
 */
import { DIMENSIONS, type DimensionId, QUESTIONS, type SceneId } from "./quiz";

export type OddoForm = "cloud" | "butter";

export interface Evidence {
  dimension: DimensionId;
  label: string;
  /** What person A said, first person. */
  a: string;
  /** What person B said (pair report only). */
  b?: string;
}

export interface PersonalCard {
  form: OddoForm;
  /** Three strongest self-reported preferences. */
  traits: Evidence[];
}

export interface PairReport {
  form: { a: OddoForm; b: OddoForm };
  inSync: Evidence[];
  offBeat: Evidence[];
  talk: string[];
  task: string;
  limits: string[];
}

const DIMENSION_IDS = Object.keys(DIMENSIONS) as DimensionId[];

function leans(answers: number[]): Map<DimensionId, number[]> {
  const out = new Map<DimensionId, number[]>();
  for (const [i, q] of QUESTIONS.entries()) {
    const opt = q.options[answers[i] ?? -1];
    if (!opt) continue;
    out.set(q.dimension, [...(out.get(q.dimension) ?? []), opt.lean]);
  }
  return out;
}

function mean(xs: number[] | undefined): number {
  return xs && xs.length > 0 ? xs.reduce((s, x) => s + x, 0) / xs.length : 0;
}

/** First-person quote for a dimension: the answer that leans hardest. */
function quote(answers: number[], dimension: DimensionId): string {
  let best = "";
  let strength = -1;
  for (const [i, q] of QUESTIONS.entries()) {
    if (q.dimension !== dimension) continue;
    const opt = q.options[answers[i] ?? -1];
    if (opt && Math.abs(opt.lean) > strength) {
      best = opt.says;
      strength = Math.abs(opt.lean);
    }
  }
  return best;
}

/** Outward (shares, plays, initiates) → butter; inward → cloud. */
export function formOf(answers: number[]): OddoForm {
  const l = leans(answers);
  const outward = mean(l.get("rhythm")) + mean(l.get("play")) + mean(l.get("reciprocity"));
  return outward > 0 ? "butter" : "cloud";
}

export function personalCard(answers: number[]): PersonalCard {
  const l = leans(answers);
  const traits = DIMENSION_IDS.map((d) => ({ d, s: Math.abs(mean(l.get(d))) }))
    .sort((x, y) => y.s - x.s)
    .slice(0, 3)
    .map(({ d }) => ({ dimension: d, label: DIMENSIONS[d].label, a: quote(answers, d) }));
  return { form: formOf(answers), traits };
}

const TASKS: Record<SceneId, string> = {
  friend: "各自写下最想一起做的三件小事，交换看看有没有重合的一件。",
  crush: "各自说一件最近让自己开心的小事，不评价，只听。",
  partner: "约一个「不看手机」的一小时，结束后各说一句感受。",
  work: "各自写下自己最擅长和最头疼的一类任务，交换后重新分一次工。",
  game: "下一局开始前，各说一句「我被队友怎样对待会上头」。",
  family: "一起翻一张旧照片，各讲一个对方不知道的当时的想法。",
};

export function pairReport(a: number[], b: number[], scene: SceneId): PairReport {
  const la = leans(a);
  const lb = leans(b);
  const rows = DIMENSION_IDS.map((d) => {
    const ma = mean(la.get(d));
    const mb = mean(lb.get(d));
    return {
      d,
      gap: Math.abs(ma - mb),
      shared: Math.abs(ma + mb) / 2,
      evidence: { dimension: d, label: DIMENSIONS[d].label, a: quote(a, d), b: quote(b, d) },
    };
  });

  const inSync = rows
    .filter((r) => r.gap <= 0.5)
    .sort((x, y) => x.gap - y.gap || y.shared - x.shared)
    .slice(0, 3)
    .map((r) => r.evidence);
  const offBeat = rows
    .filter((r) => r.gap >= 1)
    .sort((x, y) => y.gap - x.gap)
    .slice(0, 3)
    .map((r) => r.evidence);

  const talk: string[] = [];
  for (const e of offBeat) talk.push(DIMENSIONS[e.dimension].talk[0]!);
  for (const e of [...offBeat, ...inSync]) {
    if (talk.length >= 3) break;
    const t = DIMENSIONS[e.dimension].talk[1]!;
    if (!talk.includes(t)) talk.push(t);
  }

  return {
    form: { a: formOf(a), b: formOf(b) },
    inSync,
    offBeat,
    talk: talk.slice(0, 3),
    task: TASKS[scene],
    limits: [
      "这不能证明谁更在乎谁。",
      "结论只来自你们这次的回答，换个时间、换个场景可能不一样。",
      "差异不等于不合适，它只是值得聊一聊的地方。",
    ],
  };
}
