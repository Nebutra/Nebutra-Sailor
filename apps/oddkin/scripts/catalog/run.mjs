// Oddkin character catalog pipeline. Stages write to catalog/ and are resumable:
//   extract  research §2 → catalog/works/<work>.json (characters + pairs)
//   facts    per character, canon fact card (writer model)
//   verify   per fact, canon check by a judge from another model family
//   type     3 writer samples + 1 judge sample → seed type or "contested"
// Usage: node scripts/catalog/run.mjs <stage|all> [--only <workId>] [--limit N]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chatJson, failures, MODELS, pool, usage } from "./bailian.mjs";

const ROOT = path.resolve(import.meta.dirname, "../../catalog");
const RESEARCH = path.join(process.env.HOME, "workspace/work/nebutra-explore-product-2026/research_notes/oddkin-2026-10/06-character-db-coldstart.md");
const LOG = path.join(ROOT, "usage.jsonl");
const args = process.argv.slice(2);
const stage = args[0] ?? "all";
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;
const limit = args.includes("--limit") ? Number(args[args.indexOf("--limit") + 1]) : Infinity;
const CONCURRENCY = 20;

for (const d of ["works", "facts", "types"]) mkdirSync(path.join(ROOT, d), { recursive: true });
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const write = (f, v) => writeFileSync(f, `${JSON.stringify(v, null, 2)}\n`);

const RULES = `规则：只依据原作（官方剧集/动画/游戏/小说正文）的明确内容；不确定就不写；不编造集数、章节号或台词原文；概括全部用自己的话，每条不超过 40 字。`;

// ── extract ──────────────────────────────────────────────────────────────
function researchSections() {
  const md = readFileSync(RESEARCH, "utf8");
  const part = md.slice(md.indexOf("## 2. Top 15"), md.indexOf("## 3. PDB"));
  const legend = part.slice(0, part.indexOf("### 2.1"));
  return part
    .split(/\n(?=### 2\.\d+ )/)
    .filter((s) => s.startsWith("### 2."))
    .map((s) => ({ heading: s.split("\n")[0].replace(/^### 2\.\d+ /, ""), body: s, legend }));
}

async function extract() {
  const done = new Set(readdirSync(path.join(ROOT, "works")).map((f) => read(path.join(ROOT, "works", f)).title));
  const sections = researchSections()
    .filter((s) => ![...done].some((t) => s.heading.includes(t)))
    .slice(0, limit);
  await pool(sections, CONCURRENCY, async (sec) => {
    const out = await chatJson({
      model: MODELS.writer,
      log: LOG,
      system: "你是数据整理员。把给定的作品条目转成严格 JSON，只输出 JSON。",
      maxTokens: 16000,
      user: `${sec.legend}\n\n${sec.body}\n\n输出格式：
{"id":"wk_<作品拼音或英文小写下划线>","title":"作品中文名","media_type":"game|tv_cn|anime_jp|donghua|film|novel|tv_west","notes":["条目中的特殊说明，如全员未成年、需改造匹配方式"],
 "characters":[{"id":"ch_<作品简写>_<角色拼音小写下划线>","name":"条目中的主名","aliases":["条目里括号中的别名，没有就空数组"],"forms":["若条目写明双档/多形态，列出形态名，否则空数组"],"age_band":"adult|minor|child|ageless_nonhuman|unknown"}],
 "pairs":[{"a":"角色id","b":"角色id","relation":["lovers|ambiguous|besties|soulmates|family|mentor|master_servant|partners|rivals|nemesis|frenemies|childhood|betrayal"],"canonicity":"canon|fandom|canon_fandom","note":"条目里的说明文字"}]}
要求：角色和关系对必须全部来自条目，不增不减；关系对里的角色必须出现在 characters 中（条目里关系对提到但角色列表没列的，补进 characters）；age_band 依据你对原作的确定认知，不确定写 unknown。`,
    });
    const file = path.join(ROOT, "works", `${out.id}.json`);
    write(file, { ...out, source: "research/06 §2", extracted_by: MODELS.writer });
    console.log(`extract ${out.id}: ${out.characters.length} characters, ${out.pairs.length} pairs`);
  });
}

// ── facts + verify ───────────────────────────────────────────────────────
function works() {
  return readdirSync(path.join(ROOT, "works"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => read(path.join(ROOT, "works", f)))
    .filter((w) => !only || w.id === only);
}

function characterJobs() {
  return works().flatMap((w) => w.characters.map((c) => ({ work: w, c }))).slice(0, limit);
}

async function facts() {
  await pool(characterJobs(), CONCURRENCY, async ({ work, c }) => {
    const file = path.join(ROOT, "facts", `${c.id}.json`);
    if (existsSync(file)) return;
    const draft = await chatJson({
      model: MODELS.writer,
      log: LOG,
      system: `你是熟悉《${work.title}》原作的资深编辑。只输出 JSON。`,
      maxTokens: 12000,
      user: `为《${work.title}》的「${c.name}」${c.forms?.length ? `（形态：${c.forms.join("、")}）` : ""}写一张剧情事实卡：10 条最能体现其性格与决策方式的原作事实，覆盖不同剧情阶段与不同侧面（对人、对事、压力下、关键选择）。
${RULES}
格式：{"summary":"不超过 80 字的原创人物概括","facts":[{"id":"f1","stage":"剧情阶段（如：前期·选秀入宫；须王篇；稻妻主线）","behavior":"一句话行为概括"}]}`,
    });
    const verdict = await chatJson({
      model: MODELS.judge,
      log: LOG,
      system: `你是严格的事实核查员，熟悉《${work.title}》原作。只输出 JSON。`,
      maxTokens: 12000,
      user: `逐条核查以下关于《${work.title}》「${c.name}」的陈述是否符合原作。
canon = 确定符合原作；wrong = 与原作不符或张冠李戴；unsure = 你不能确定。不要因为表述简化就判 wrong，只核查事实本身。
${JSON.stringify(draft.facts)}
格式：{"verdicts":[{"id":"f1","verdict":"canon|wrong|unsure","reason":"不超过 30 字"}]}`,
    });
    const byId = new Map(verdict.verdicts.map((v) => [v.id, v]));
    const kept = draft.facts.filter((f) => byId.get(f.id)?.verdict === "canon");
    write(file, {
      id: c.id,
      work_id: work.id,
      name: c.name,
      summary: draft.summary,
      facts: kept,
      dropped: draft.facts.filter((f) => byId.get(f.id)?.verdict !== "canon").map((f) => ({ ...f, check: byId.get(f.id) ?? null })),
      writer: MODELS.writer,
      judge: MODELS.judge,
    });
    console.log(`facts ${c.id}: kept ${kept.length}/${draft.facts.length}`);
  });
}

// ── type ─────────────────────────────────────────────────────────────────
const TYPE_PROMPT = (work, f) => `根据下列《${work.title}》「${f.name}」的原作事实，判断其 MBTI 风格四维偏好与九型人格。每个判断必须引用事实 id；没有事实支撑的维度给出 "X" 表示不确定。
事实：${JSON.stringify(f.facts)}
格式：{"mbti":"四个字母，不确定的位置用X","letters":{"EI":{"pick":"E|I|X","why":"不超过30字","facts":["f1"]},"SN":{...},"TF":{...},"JP":{...}},"enneagram":{"type":1-9,"wing":1-9或null,"why":"不超过30字","facts":["f2"]},"confidence":0-1}`;

function majority(values) {
  const counts = {};
  for (const v of values) counts[v] = (counts[v] ?? 0) + 1;
  const [top, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  return { top, n, counts };
}

async function type() {
  const jobs = characterJobs().filter(({ c }) => existsSync(path.join(ROOT, "facts", `${c.id}.json`)));
  await pool(jobs, CONCURRENCY, async ({ work, c }) => {
    const file = path.join(ROOT, "types", `${c.id}.json`);
    if (existsSync(file)) return;
    const f = read(path.join(ROOT, "facts", `${c.id}.json`));
    if (f.facts.length < 5) {
      write(file, { id: c.id, status: "insufficient_facts", facts: f.facts.length });
      return;
    }
    const system = "你是严谨的类型学分析者。只依据给定事实判断，只输出 JSON。";
    const samples = await Promise.all([
      ...[0, 1, 2].map(() => chatJson({ model: MODELS.sampler, log: LOG, system, user: TYPE_PROMPT(work, f), temperature: 0.8, maxTokens: 12000 })),
      chatJson({ model: MODELS.judge, log: LOG, system, user: TYPE_PROMPT(work, f), maxTokens: 12000 }),
    ]);
    const mbti = majority(samples.map((s) => s.mbti));
    const ennea = majority(samples.map((s) => String(s.enneagram?.type)));
    const seedOk = mbti.n >= 3 && !String(mbti.top).includes("X");
    write(file, {
      id: c.id,
      work_id: work.id,
      status: seedOk ? "seeded" : "contested",
      mbti: { seed: seedOk ? mbti.top : null, distribution: mbti.counts },
      enneagram: { seed: ennea.n >= 3 ? Number(ennea.top) : null, distribution: ennea.counts },
      samples: samples.map((s, i) => ({ model: i < 3 ? MODELS.sampler : MODELS.judge, ...s })),
      seed_weight_votes: 3,
    });
    console.log(`type ${c.id}: ${seedOk ? mbti.top : `contested ${JSON.stringify(mbti.counts)}`}`);
  });
}

const stages = { extract, facts, type };
for (const s of stage === "all" ? ["extract", "facts", "type"] : [stage]) {
  await stages[s]();
}
console.log(`\n${usage.calls} calls · ≈ ¥${usage.cny.toFixed(2)} · ${failures.length} items failed (rerun to retry)`);
