/**
 * The shipped character catalog and the two lookups the main loop needs:
 * same-type characters (step 3) and the character pair that best mirrors two
 * users (step 6). Pure functions over the exported JSON.
 */
import data from "@/data/catalog.json";
import { type MbtiType, mbtiToSocionics, type Relation, relation } from "./socionics";

export interface Work {
  id: string;
  title: string;
  media_type: string;
}
export interface Character {
  id: string;
  work: string;
  name: string;
  aliases: string[];
  age_band: string;
  summary: string | null;
  evidence: number;
  mbti: string | null;
  mbti_lean: string | null;
  mbti_votes: Record<string, number> | null;
  enneagram: number | null;
  status: string;
}
export interface Pair {
  a: string;
  b: string;
  relation: string[];
  canonicity: string;
  note: string;
  work: string;
}

// Launch priority from research/06 §1 (heat evidence), not alphabetical.
const PRIORITY = ["原神", "崩坏：星穹铁道", "甄嬛传", "恋与深空", "王者荣耀", "咒术回战", "庆余年", "名侦探柯南", "琅琊榜", "海贼王", "哪吒", "间谍过家家", "盗墓笔记", "排球少年", "疯狂动物城"];
const rank = (w: Work) => {
  const i = PRIORITY.findIndex((t) => w.title.startsWith(t));
  return i < 0 ? 99 : i;
};
export const WORKS = (data.works as Work[]).slice().sort((a, b) => rank(a) - rank(b));
export const CHARACTERS = data.characters as Character[];
export const PAIRS = data.pairs as Pair[];
const BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));
const WORK_BY_ID = new Map(WORKS.map((w) => [w.id, w]));

export const character = (id: string) => BY_ID.get(id);
export const work = (id: string) => WORK_BY_ID.get(id);

/** Seeded type, else the contested lean. */
export const typeOf = (c: Character) => c.mbti ?? c.mbti_lean;

const isMbti = (t: string | null): t is MbtiType => !!t && /^[EI][NS][TF][JP]$/.test(t);

/** Characters of exactly this type: favourite works first, taking turns across works. */
export function sameType(mbti: MbtiType, favourites: string[], limit = 6): Character[] {
  const pool = CHARACTERS.filter((c) => typeOf(c) === mbti).sort((x, y) => Number(!!y.mbti) - Number(!!x.mbti) || y.evidence - x.evidence);
  const order = [...favourites, ...WORKS.map((w) => w.id).filter((id) => !favourites.includes(id))];
  const queues = order.map((id) => pool.filter((c) => c.work === id)).filter((q) => q.length > 0);
  const out: Character[] = [];
  while (out.length < limit && queues.some((q) => q.length > 0)) {
    for (const q of queues) {
      const next = q.shift();
      if (next && out.length < limit) out.push(next);
    }
  }
  return out;
}

export type Scene = "friend" | "crush" | "partner" | "work" | "game" | "family";

const ROMANCE = new Set(["lovers", "ambiguous"]);
const SCENE_RELATIONS: Record<Scene, string[] | null> = {
  friend: ["besties", "soulmates", "partners", "childhood", "frenemies", "rivals"],
  crush: ["ambiguous", "lovers", "frenemies", "childhood"],
  partner: ["lovers", "ambiguous", "soulmates"],
  work: ["partners", "master_servant", "mentor", "rivals"],
  game: ["partners", "rivals", "frenemies", "besties"],
  family: ["family", "mentor", "childhood"],
};

const isMinor = (c: Character) => c.age_band === "minor" || c.age_band === "child";

export interface CpMatch {
  pair: Pair;
  /** Character standing in for person A, and for person B. */
  asA: Character;
  asB: Character;
  score: number;
  sameRelation: boolean;
}

/**
 * The famous pair that best mirrors two people: same Socionics relation as the
 * two users, exact types preferred, favourite works preferred, scene-appropriate,
 * and never romantic when either character is a minor.
 */
export function cpMatches(
  a: MbtiType,
  b: MbtiType,
  scene: Scene,
  favourites: string[],
  limit = 3,
): { relation: Relation; matches: CpMatch[] } {
  const rel = relation(mbtiToSocionics(a), mbtiToSocionics(b));
  const fav = new Set(favourites);
  const wanted = SCENE_RELATIONS[scene];
  const out: CpMatch[] = [];
  for (const pair of PAIRS) {
    const x = BY_ID.get(pair.a);
    const y = BY_ID.get(pair.b);
    if (!x || !y || !isMbti(typeOf(x)) || !isMbti(typeOf(y))) continue;
    const romantic = pair.relation.some((r) => ROMANCE.has(r));
    if (romantic && (isMinor(x) || isMinor(y))) continue;
    if (wanted && !pair.relation.some((r) => wanted.includes(r))) continue;
    for (const [asA, asB] of [
      [x, y],
      [y, x],
    ] as const) {
      const sameRelation = relation(mbtiToSocionics(typeOf(asA) as MbtiType), mbtiToSocionics(typeOf(asB) as MbtiType)) === rel;
      const score =
        (sameRelation ? 4 : 0) +
        (typeOf(asA) === a ? 3 : 0) +
        (typeOf(asB) === b ? 3 : 0) +
        (fav.has(pair.work) ? 2 : 0) +
        (pair.canonicity === "canon" ? 1 : 0);
      out.push({ pair, asA, asB, score, sameRelation });
    }
  }
  out.sort((m, n) => n.score - m.score);
  const seen = new Set<string>();
  const unique = out.filter((m) => {
    const k = `${m.pair.a}|${m.pair.b}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return { relation: rel, matches: unique.slice(0, limit) };
}
