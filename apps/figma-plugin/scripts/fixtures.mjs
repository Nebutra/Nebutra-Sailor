/**
 * Writes the test fixtures in src/__fixtures__/ from the design site's real
 * token export, trimmed so a diff stays readable.
 *
 *   node scripts/fixtures.mjs                 fetch from http://localhost:3109
 *   node scripts/fixtures.mjs <dir>           read <file> from a directory
 *   node scripts/fixtures.mjs <origin>        fetch from another origin
 *
 * Trimming is deterministic and keeps the shapes the plugin has to handle:
 * the first few variables of every collection and type, aliases (forward,
 * chained and across collections), the variables that sit in Theme for one
 * language and in Base for another, one that only Vercel has, and every alias
 * target those need. Every file keeps the same variable ids, so tests can
 * import one after another. Values, names, scopes and descriptions are copied
 * as served.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FILES = [
  "vercel.figma.json",
  "vercel.light.figma.json",
  "vercel.dark.figma.json",
  "linear.figma.json",
];
const PER_GROUP = 6;
const ALIAS_HOLDERS = 6;
const EXTRA = ["brand-primary", "primary", "ring", "status-info", "brand-category-carbon"];
const SKIPPED_PER_REASON = 2;

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "__fixtures__");

const isAlias = (value) =>
  typeof value === "object" && value !== null && value.type === "VARIABLE_ALIAS";

async function load(source, file) {
  if (/^https?:\/\//u.test(source)) {
    const url = `${source.replace(/\/$/u, "")}/tokens/export/${file}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    return response.json();
  }
  return JSON.parse(await readFile(join(source, file), "utf8"));
}

/** The ids to keep, chosen from the first document and closed over aliases in all of them. */
export function selectIds(documents) {
  const [first] = documents;
  const keep = new Set();
  const groups = new Map();
  for (const variable of first.variables) {
    const key = `${variable.collectionId}:${variable.resolvedType}`;
    const count = groups.get(key) ?? 0;
    if (count < PER_GROUP) keep.add(variable.id);
    groups.set(key, count + 1);
  }
  const holders = first.variables.filter((variable) =>
    Object.values(variable.valuesByMode).some(isAlias),
  );
  for (const variable of holders.slice(0, ALIAS_HOLDERS)) keep.add(variable.id);
  const order = new Map(first.variables.map((variable, index) => [variable.id, index]));
  const forward = first.variables.find((variable, index) =>
    Object.values(variable.valuesByMode).some(
      (value) => isAlias(value) && (order.get(value.id) ?? 0) > index,
    ),
  );
  if (forward) keep.add(forward.id);
  for (const id of EXTRA) if (order.has(id)) keep.add(id);

  let grew = true;
  while (grew) {
    grew = false;
    for (const document of documents)
      for (const variable of document.variables) {
        if (!keep.has(variable.id)) continue;
        for (const value of Object.values(variable.valuesByMode))
          if (isAlias(value) && !keep.has(value.id)) {
            keep.add(value.id);
            grew = true;
          }
      }
  }
  return keep;
}

export function selectSkipped(document) {
  const seen = new Map();
  return document.skipped
    .filter((entry) => {
      const count = seen.get(entry.reason) ?? 0;
      seen.set(entry.reason, count + 1);
      return count < SKIPPED_PER_REASON;
    })
    .map((entry) => entry.cssVar);
}

export function trim(document, ids, skipped) {
  return {
    ...document,
    variables: document.variables.filter((variable) => ids.has(variable.id)),
    skipped: document.skipped.filter((entry) => skipped.has(entry.cssVar)),
  };
}

async function main() {
  const source = process.argv[2] ?? "http://localhost:3109";
  const documents = await Promise.all(FILES.map((file) => load(source, file)));
  const ids = selectIds(documents);
  const skipped = new Set(selectSkipped(documents[0]));
  await mkdir(OUT, { recursive: true });
  for (const [index, file] of FILES.entries()) {
    const trimmed = trim(documents[index], ids, skipped);
    await writeFile(join(OUT, file), `${JSON.stringify(trimmed, null, 2)}\n`);
    process.stdout.write(
      `${file}: ${trimmed.variables.length} variables, ${trimmed.skipped.length} skipped\n`,
    );
  }
  const index = await load(source, "index.json");
  const figmaIndex = { ...index, files: index.files.filter((file) => file.format === "figma") };
  await writeFile(join(OUT, "index.json"), `${JSON.stringify(figmaIndex, null, 2)}\n`);
  process.stdout.write(
    `index.json: ${figmaIndex.languages.length} languages, ${figmaIndex.files.length} files\n`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
