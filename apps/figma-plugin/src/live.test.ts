/**
 * Every Figma file a running design site serves, through the fake API.
 *
 * Skipped unless FIGMA_PLUGIN_LIVE_ORIGIN is set, because it needs a server:
 *
 *   FIGMA_PLUGIN_LIVE_ORIGIN=http://localhost:3109 pnpm --filter @nebutra/figma-plugin test:live
 *
 * The unit tests use trimmed fixtures; this checks the whole files. Each one
 * is imported into an empty file and read back field by field, then imported
 * again with zero writes. Then every language over every other one, and each
 * language through light, both, dark and both again.
 */

import { beforeAll, describe, expect, it } from "vitest";
import index from "./__fixtures__/index.json";
import { isAlias } from "./core/doc";
import { KEY, NAMESPACE } from "./core/snapshot";
import { FakeFigma } from "./test/fake-figma";
import { documentOf, importInto, importOk, planFor } from "./test/harness";

// This tsconfig types Figma's sandbox, which has no Node; vitest runs this file in Node.
declare const process: { env: Record<string, string | undefined> };

const ORIGIN = process.env.FIGMA_PLUGIN_LIVE_ORIGIN;
const LANGUAGES = index.languages.map((language) => language.id);
const SUFFIXES = ["", ".light", ".dark"];
const files = new Map<string, unknown>();
const file = (name: string) => {
  const input = files.get(name);
  if (input === undefined) throw new Error(`${name} was not fetched`);
  return input;
};

/** Every way the variables in `fake` differ from what `input` asks for. */
function differences(fake: FakeFigma, input: unknown): string[] {
  const doc = documentOf(input);
  const problems: string[] = [];
  const byKey = new Map(
    fake.variables.map((variable) => [
      variable.getSharedPluginData(NAMESPACE, KEY.cssVar),
      variable,
    ]),
  );
  for (const variable of doc.variables) {
    const real = byKey.get(variable.id);
    if (!real) {
      problems.push(`${variable.id}: missing`);
      continue;
    }
    if (real.name !== variable.name) problems.push(`${variable.id}: name ${real.name}`);
    if (real.resolvedType !== variable.resolvedType) problems.push(`${variable.id}: type`);
    if (real.description !== variable.description) problems.push(`${variable.id}: description`);
    if (real.codeSyntax.WEB !== variable.codeSyntax.WEB)
      problems.push(`${variable.id}: codeSyntax`);
    if ([...real.scopes].sort().join() !== [...variable.scopes].sort().join())
      problems.push(`${variable.id}: scopes ${real.scopes.join()}`);

    const collection = doc.collections.find((entry) => entry.id === variable.collectionId);
    // A Base variable that already lives in Theme holds its one value in every Theme mode.
    const moved = real.collection.getSharedPluginData(NAMESPACE, KEY.collection) !== collection?.id;
    for (const [modeId, desired] of Object.entries(variable.valuesByMode)) {
      const modeName = collection?.modes.find((mode) => mode.modeId === modeId)?.name;
      const targets = real.collection.modes.filter((mode) => moved || mode.name === modeName);
      if (!targets.length) problems.push(`${variable.id}: no ${modeName} mode`);
      for (const target of targets) {
        const stored = real.values.get(target.modeId);
        const where = `${variable.id}@${target.name}`;
        if (isAlias(desired)) {
          const id = (stored as { id?: string } | undefined)?.id;
          const pointsAt = fake.variables.find((candidate) => candidate.id === id);
          if (pointsAt?.getSharedPluginData(NAMESPACE, KEY.cssVar) !== desired.id)
            problems.push(`${where}: alias to ${pointsAt?.name}`);
        } else if (typeof desired === "number") {
          // Figma stores floats in 32 bits.
          if (
            typeof stored !== "number" ||
            Math.abs(stored - desired) > 1e-5 * Math.max(1, Math.abs(desired))
          )
            problems.push(`${where}: ${String(stored)}`);
        } else if (typeof desired === "object") {
          const color = stored as Record<string, number> | undefined;
          for (const channel of ["r", "g", "b", "a"] as const)
            if (Math.abs((color?.[channel] ?? -1) - (desired[channel] ?? 1)) > 1e-4)
              problems.push(`${where}: ${channel}`);
        } else if (stored !== desired) problems.push(`${where}: ${String(stored)}`);
      }
    }
  }
  return problems;
}

describe.skipIf(!ORIGIN)("live exports", () => {
  beforeAll(async () => {
    const served = await (await fetch(`${ORIGIN}/tokens/export/index.json`)).json();
    expect(served.languages.map((language: { id: string }) => language.id)).toEqual(LANGUAGES);
    for (const language of LANGUAGES)
      for (const suffix of SUFFIXES) {
        const name = `${language}${suffix}.figma.json`;
        const response = await fetch(`${ORIGIN}/tokens/export/${name}`);
        if (!response.ok) throw new Error(`${name}: ${response.status}`);
        files.set(name, await response.json());
      }
  });

  for (const language of LANGUAGES)
    for (const suffix of SUFFIXES) {
      const name = `${language}${suffix}.figma.json`;
      it(`${name} imports, reads back, and re-runs with no writes`, async () => {
        const fake = new FakeFigma();
        const first = await importOk(fake, file(name));
        expect(first.failed).toEqual([]);
        expect(first.report.created).toHaveLength(documentOf(file(name)).variables.length);
        expect(differences(fake, file(name))).toEqual([]);
        const again = await importOk(fake, file(name));
        expect(again.writes).toBe(0);
      });
    }

  for (const from of LANGUAGES)
    for (const to of LANGUAGES) {
      if (from === to) continue;
      it(`${from} then ${to} settles`, async () => {
        const fake = new FakeFigma();
        await importOk(fake, file(`${from}.figma.json`));
        const switched = await importOk(fake, file(`${to}.figma.json`));
        expect(switched.failed).toEqual([]);
        expect(switched.report.languageChange).toEqual({ from, to });
        // What the file blocks (a variable stuck in the other collection) is reported, not written.
        const blocked = switched.report.skipped
          .filter((entry) => entry.source === "file")
          .map((entry) => entry.id);
        const problems = differences(fake, file(`${to}.figma.json`)).filter(
          (problem) => !blocked.includes(problem.split(/[:@]/u)[0] ?? ""),
        );
        expect(problems).toEqual([]);
        expect((await planFor(fake, file(`${to}.figma.json`))).ops).toEqual([]);
      });
    }

  for (const language of LANGUAGES)
    it(`${language} through light, both, dark and both settles each time`, async () => {
      const fake = new FakeFigma();
      for (const suffix of [".light", "", ".dark", ""]) {
        const input = file(`${language}${suffix}.figma.json`);
        expect((await importOk(fake, input)).failed, suffix).toEqual([]);
        expect((await importOk(fake, input)).writes, suffix).toBe(0);
      }
      expect(differences(fake, file(`${language}.figma.json`))).toEqual([]);
      const theme = fake.collections.find((collection) => collection.name === "Theme");
      expect(theme?.modes.map((mode) => mode.name).sort()).toEqual(["Dark", "Light"]);
    });

  it("on a one-mode plan, imports one mode and refuses both without a trace", async () => {
    const fake = new FakeFigma({ modeLimit: 1 });
    expect((await importOk(fake, file("factory.dark.figma.json"))).failed).toEqual([]);
    const before = JSON.stringify(fake.collections.map((collection) => collection.modes));
    const both = await importInto(fake, file("factory.figma.json"));
    expect(both.ok).toBe(false);
    expect(JSON.stringify(fake.collections.map((collection) => collection.modes))).toBe(before);
  });
});
