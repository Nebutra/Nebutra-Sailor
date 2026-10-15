// catalog/ (pipeline output) → src/data/catalog.json (what the app ships).
// Only seeded characters carry a type; contested ones ship with their vote distribution.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../../catalog");
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const lean = (dist) => {
  const top = Object.entries(dist ?? {}).filter(([k]) => /^[EI][NS][TF][JP]$/.test(k)).sort((a, b) => b[1] - a[1])[0];
  return top && top[1] >= 2 ? top[0] : null;
};
const works = readdirSync(path.join(ROOT, "works")).map((f) => read(path.join(ROOT, "works", f)));

const out = { generated_at: new Date().toISOString(), works: [], characters: [], pairs: [] };
for (const w of works) {
  out.works.push({ id: w.id, title: w.title, media_type: w.media_type });
  for (const c of w.characters) {
    const ff = path.join(ROOT, "facts", `${c.id}.json`);
    const tf = path.join(ROOT, "types", `${c.id}.json`);
    const facts = existsSync(ff) ? read(ff) : null;
    const t = existsSync(tf) ? read(tf) : null;
    out.characters.push({
      id: c.id,
      work: w.id,
      name: c.name,
      aliases: c.aliases,
      age_band: c.age_band,
      summary: facts?.summary ?? null,
      evidence: facts?.facts?.length ?? 0,
      mbti: t?.mbti?.seed ?? null,
      // Contested characters still get a lean (plurality of the 4 judgements) so they can
      // take part in matching; the UI labels them 争议中 and community votes settle them.
      mbti_lean: t?.mbti?.seed ?? lean(t?.mbti?.distribution),
      mbti_votes: t?.mbti?.distribution ?? null,
      enneagram: t?.enneagram?.seed ?? null,
      status: t?.status ?? "pending",
    });
  }
  for (const p of w.pairs) out.pairs.push({ ...p, work: w.id });
}
writeFileSync(path.resolve(import.meta.dirname, "../../src/data/catalog.json"), `${JSON.stringify(out)}\n`);
const typed = out.characters.filter((c) => c.mbti).length;
console.log(`${out.works.length} works · ${out.characters.length} characters (${typed} typed) · ${out.pairs.length} pairs`);
