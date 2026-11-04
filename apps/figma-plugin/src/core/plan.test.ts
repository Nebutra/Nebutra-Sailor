import { describe, expect, it } from "vitest";
import linear from "../__fixtures__/linear.figma.json";
import vercelDark from "../__fixtures__/vercel.dark.figma.json";
import vercel from "../__fixtures__/vercel.figma.json";
import vercelLight from "../__fixtures__/vercel.light.figma.json";
import { FakeFigma } from "../test/fake-figma";
import { alias, documentOf, importOk, makeDoc, planFor } from "../test/harness";
import { isAlias } from "./doc";
import type { Op } from "./plan";
import { NAMESPACE } from "./snapshot";

// biome-ignore lint/suspicious/noExplicitAny: tests edit fixtures freely
const copy = (value: unknown): any => JSON.parse(JSON.stringify(value));
const kinds = (ops: Op[]) => ops.map((op) => op.kind);
const ids = (entries: { id: string }[]) => entries.map((entry) => entry.id).sort();

describe("plan: a file with no Nebutra variables", () => {
  it("creates both collections, their modes, every variable, then the values", async () => {
    const { ops, report } = await planFor(new FakeFigma(), vercel);
    const order = kinds(ops);

    expect(ops.slice(0, 6)).toEqual([
      { kind: "createCollection", collection: "base", name: "Base", initialMode: "value" },
      { kind: "renameMode", collection: "base", mode: "value", name: "Value" },
      { kind: "createCollection", collection: "theme", name: "Theme", initialMode: "light" },
      { kind: "renameMode", collection: "theme", mode: "light", name: "Light" },
      { kind: "addMode", collection: "theme", mode: "dark", name: "Dark" },
      { kind: "tagCollection", collection: "base", language: "vercel" },
    ]);
    const lastCreate = order.lastIndexOf("createVariable");
    const firstValue = order.findIndex((kind) => kind === "setValue" || kind === "setAlias");
    expect(lastCreate).toBeLessThan(firstValue);
    expect(order.lastIndexOf("setValue")).toBeLessThan(order.indexOf("setAlias"));

    expect(report.created).toHaveLength(vercel.variables.length);
    expect(report.updated).toEqual([]);
    expect(report.unchanged).toEqual([]);
    expect(report.collections.map((entry) => [entry.key, entry.status, entry.modesAdded])).toEqual([
      ["base", "created", ["Value"]],
      ["theme", "created", ["Light", "Dark"]],
    ]);
  });

  it("lists the tokens the export skipped, with the export's reasons", async () => {
    const { report } = await planFor(new FakeFigma(), vercel);
    expect(report.skipped).toEqual(
      vercel.skipped.map((entry) => ({
        id: entry.cssVar.slice(2),
        name: entry.name,
        reason: entry.reason,
        source: "export",
      })),
    );
  });

  it("sets description, scopes and code syntax from the file", async () => {
    const { ops } = await planFor(new FakeFigma(), vercel);
    const primary = vercel.variables.find((variable) => variable.id === "primary");
    const forPrimary = ops.filter((op) => "id" in op && op.id === "primary");
    expect(forPrimary).toEqual(
      expect.arrayContaining([
        { kind: "setDescription", id: "primary", description: primary?.description },
        { kind: "setScopes", id: "primary", scopes: primary?.scopes },
        { kind: "setCodeSyntax", id: "primary", web: "hsl(var(--primary))" },
        { kind: "tagVariable", id: "primary" },
      ]),
    );
  });

  it("orders alias writes so every target is written before what points at it", async () => {
    const { ops } = await planFor(new FakeFigma(), vercel);
    const aliasOps = ops.filter(
      (op): op is Extract<Op, { kind: "setAlias" }> => op.kind === "setAlias",
    );
    const written = new Set<string>();
    const holders = new Set(aliasOps.map((op) => op.id));
    for (const op of aliasOps) {
      if (holders.has(op.target))
        expect(written.has(op.target), `${op.id} -> ${op.target}`).toBe(true);
      written.add(op.id);
    }
    // The fixture keeps a forward alias: the holder comes before its target in the file.
    expect(aliasOps.some((op) => op.id === "brand-gradient-start" && op.target === "primary")).toBe(
      true,
    );
  });

  it("writes a chain from its end, whatever order the file lists it in", async () => {
    const doc = makeDoc([
      { id: "a", value: alias("b") },
      { id: "b", value: alias("c") },
      { id: "c" },
    ]);
    const { ops } = await planFor(new FakeFigma(), doc);
    const aliasOrder = ops.flatMap((op) => (op.kind === "setAlias" ? [op.id] : []));
    expect(aliasOrder).toEqual(["b", "b", "a", "a"]);
  });

  it("opens the Theme collection in the language's default mode", async () => {
    const { ops } = await planFor(new FakeFigma(), linear);
    expect(
      ops
        .filter(
          (op) => op.kind !== "tagCollection" && "collection" in op && op.collection === "theme",
        )
        .slice(0, 3),
    ).toEqual([
      { kind: "createCollection", collection: "theme", name: "Theme", initialMode: "dark" },
      { kind: "renameMode", collection: "theme", mode: "dark", name: "Dark" },
      { kind: "addMode", collection: "theme", mode: "light", name: "Light" },
    ]);
  });

  it("creates one Theme mode from a single-mode file", async () => {
    const { ops } = await planFor(new FakeFigma(), vercelDark);
    expect(ops.filter((op) => op.kind === "addMode")).toEqual([]);
    expect(ops).toContainEqual({
      kind: "createCollection",
      collection: "theme",
      name: "Theme",
      initialMode: "dark",
    });
  });
});

describe("plan: running again", () => {
  it("has nothing to do when the file has not changed", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const { ops, report } = await planFor(fake, vercel);
    expect(ops).toEqual([]);
    expect(report.created).toEqual([]);
    expect(report.updated).toEqual([]);
    expect(ids(report.unchanged)).toEqual(ids(vercel.variables));
    expect(report.collections.map((entry) => entry.status)).toEqual(["unchanged", "unchanged"]);
  });

  it("treats float32 rounding as unchanged", async () => {
    const fake = new FakeFigma();
    const doc = makeDoc([
      { id: "gap-third", collectionId: "base", value: 1 / 3 },
      { id: "tint", resolvedType: "COLOR", value: { r: 0.1, g: 0.2, b: 0.3, a: 0.7 } },
    ]);
    await importOk(fake, doc);
    expect(fake.variable("Base", "gap/third")?.values.values().next().value).not.toBe(1 / 3);
    expect((await planFor(fake, doc)).ops).toEqual([]);
  });

  it("updates only what changed and says what", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const next = copy(vercel);
    const primary = next.variables.find((variable: { id: string }) => variable.id === "primary");
    primary.valuesByMode.dark = { r: 0.5, g: 0.5, b: 0.5, a: 1 };
    primary.description = "Changed.";
    const { ops, report } = await planFor(fake, next);
    expect(ops).toEqual([
      { kind: "setDescription", id: "primary", description: "Changed." },
      {
        kind: "setValue",
        id: "primary",
        collection: "theme",
        mode: "dark",
        value: { r: 0.5, g: 0.5, b: 0.5, a: 1 },
      },
    ]);
    expect(report.updated).toEqual([
      { id: "primary", name: "shadcn/primary", changes: ["description", "value (Dark)"] },
    ]);
    expect(report.unchanged).toHaveLength(vercel.variables.length - 1);
  });

  it("compares scopes as a set", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const next = copy(vercel);
    for (const variable of next.variables) variable.scopes.reverse();
    expect((await planFor(fake, next)).ops).toEqual([]);
  });

  it("renames a variable in place instead of creating another", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const before = fake.variable("Theme", "shadcn/primary")?.id;
    const next = copy(vercel);
    next.variables.find((variable: { id: string }) => variable.id === "primary").name =
      "action/primary";
    const { ops, report } = await planFor(fake, next);
    expect(ops).toEqual([{ kind: "renameVariable", id: "primary", name: "action/primary" }]);
    expect(report.updated).toEqual([{ id: "primary", name: "action/primary", changes: ["name"] }]);
    await importOk(fake, next);
    expect(fake.variable("Theme", "action/primary")?.id).toBe(before);
  });

  it("swaps two names through a temporary one", async () => {
    const fake = new FakeFigma();
    await importOk(
      fake,
      makeDoc([
        { id: "a", name: "one" },
        { id: "b", name: "two" },
      ]),
    );
    const swapped = makeDoc([
      { id: "a", name: "two" },
      { id: "b", name: "one" },
    ]);
    const { ops } = await planFor(fake, swapped);
    expect(kinds(ops)).toEqual([
      "renameVariable",
      "renameVariable",
      "renameVariable",
      "renameVariable",
    ]);
    const result = await importOk(fake, swapped);
    expect(result.failed).toEqual([]);
    expect(fake.variable("Theme", "two")?.getSharedPluginData(NAMESPACE, "cssVar")).toBe("a");
    expect(fake.variable("Theme", "one")?.getSharedPluginData(NAMESPACE, "cssVar")).toBe("b");
  });

  it("lists variables the file no longer has as stale and never deletes them", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const { ops, report } = await planFor(fake, linear);
    expect(report.stale).toEqual([{ id: "brand-category-carbon", name: "brand/category-carbon" }]);
    expect(ops.some((op) => "id" in op && op.id === "brand-category-carbon")).toBe(false);
    await importOk(fake, linear);
    expect(fake.variable("Base", "brand/category-carbon")).toBeDefined();
  });
});

describe("plan: modes", () => {
  it("adds Dark to a Theme that only has Light, and leaves Light alone", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercelLight);
    const { ops, report } = await planFor(fake, vercelDark);
    expect(ops[0]).toEqual({ kind: "addMode", collection: "theme", mode: "dark", name: "Dark" });
    expect(ops.some((op) => "mode" in op && op.kind.startsWith("set") && op.mode === "light")).toBe(
      false,
    );
    expect(report.collections.find((entry) => entry.key === "theme")).toMatchObject({
      status: "updated",
      modesAdded: ["Dark"],
    });
  });

  it("ends with the same variables whether the modes came in one file or two", async () => {
    const once = new FakeFigma();
    await importOk(once, vercel);
    const twice = new FakeFigma();
    await importOk(twice, vercelLight);
    await importOk(twice, vercelDark);
    const view = (fake: FakeFigma) =>
      Object.fromEntries(
        fake.live().flatMap((collection) =>
          collection.variables.map((variable) => {
            const values = fake.valuesByName(variable);
            return [
              `${collection.name}/${variable.name}`,
              { Light: values.Light ?? values.Value, Dark: values.Dark ?? values.Value },
            ];
          }),
        ),
      );
    expect(view(twice)).toEqual(view(once));
  });

  it("matches modes by name, ignoring case", async () => {
    const fake = new FakeFigma();
    const theme = fake.seedCollection("Theme", ["light", "DARK"]);
    theme.setSharedPluginData(NAMESPACE, "collection", "theme");
    theme.setSharedPluginData(NAMESPACE, "language", "vercel");
    const { ops, bindings } = await planFor(fake, vercel);
    expect(ops.filter((op) => op.kind === "addMode")).toEqual([]);
    expect(bindings.modes.theme).toEqual({
      light: theme.modes[0]?.modeId,
      dark: theme.modes[1]?.modeId,
    });
  });

  it("notes when the file's default mode is not the one Figma opens in", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const { report } = await planFor(fake, linear);
    expect(report.notes.join("\n")).toMatch(/opens in Light.*Linear opens in Dark/);
  });
});

describe("plan: another design language", () => {
  it("updates the same variables in place and reports the switch", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const { ops, report } = await planFor(fake, linear);
    expect(report.languageChange).toEqual({ from: "vercel", to: "linear" });
    expect(ops).toContainEqual({ kind: "tagCollection", collection: "theme", language: "linear" });
    expect(report.created).toEqual([]);
    expect(report.updated.length).toBeGreaterThan(0);
  });

  it("writes a Base value to every Theme mode when the variable already lives in Theme", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const brand = linear.variables.find((variable) => variable.id === "brand-primary");
    expect(brand?.collectionId).toBe("base");
    const { ops, report } = await planFor(fake, linear);
    const writes = ops.filter(
      (op): op is Extract<Op, { kind: "setValue" | "setAlias" }> =>
        (op.kind === "setValue" || op.kind === "setAlias") && op.id === "brand-primary",
    );
    expect(writes.map((op) => [op.collection, op.mode])).toEqual([
      ["theme", "light"],
      ["theme", "dark"],
    ]);
    expect(report.updated.find((entry) => entry.id === "brand-primary")).toBeDefined();
    expect(report.notes.join("\n")).toMatch(/in Base in this export but already in Theme/);
  });

  it("skips a Theme variable that already lives in Base, because Figma cannot move it", async () => {
    const fake = new FakeFigma();
    await importOk(fake, linear);
    const { ops, report } = await planFor(fake, vercel);
    expect(report.skipped).toContainEqual({
      id: "brand-primary",
      name: "brand/primary",
      reason: expect.stringMatching(/in Base in this file.*cannot move/),
      source: "file",
    });
    expect(ops.some((op) => "id" in op && op.id === "brand-primary")).toBe(false);
    // Still bound: what points at it keeps pointing at it.
    const result = await importOk(fake, vercel);
    expect(result.failed).toEqual([]);
  });
});

describe("plan: what is already in the file", () => {
  it("ignores collections the plugin did not create, even with the same name", async () => {
    const fake = new FakeFigma();
    const mine = fake.seedCollection("Theme", ["Light", "Dark"]);
    fake.seedVariable(mine, "shadcn/primary", "COLOR");
    const { ops, report } = await planFor(fake, vercel);
    expect(ops).toContainEqual({
      kind: "createCollection",
      collection: "theme",
      name: "Theme",
      initialMode: "light",
    });
    expect(report.notes.join("\n")).toMatch(/already has a collection named "Theme"/);
    await importOk(fake, vercel);
    expect(mine.variables.map((variable) => variable.name)).toEqual(["shadcn/primary"]);
  });

  it("ignores an extended collection even when it carries the plugin's tags", async () => {
    const fake = new FakeFigma();
    const extended = fake.seedCollection("Theme", ["Light", "Dark"], { isExtension: true });
    extended.setSharedPluginData(NAMESPACE, "collection", "theme");
    const { ops } = await planFor(fake, vercel);
    expect(ops).toContainEqual({
      kind: "createCollection",
      collection: "theme",
      name: "Theme",
      initialMode: "light",
    });
  });

  it("adopts an untagged variable with the same name in a Nebutra collection", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const primary = fake.variable("Theme", "shadcn/primary");
    primary?.setSharedPluginData(NAMESPACE, "cssVar", "");
    const { ops, report } = await planFor(fake, vercel);
    expect(ops).toEqual([{ kind: "tagVariable", id: "primary" }]);
    expect(report.updated).toEqual([
      { id: "primary", name: "shadcn/primary", changes: ["adopted"] },
    ]);
    await importOk(fake, vercel);
    expect(fake.variable("Theme", "shadcn/primary")?.id).toBe(primary?.id);
  });

  it("skips variables whose type changed, since Figma cannot change a type", async () => {
    const fake = new FakeFigma();
    await importOk(
      fake,
      makeDoc([{ id: "size" }, { id: "gap", value: alias("size") }, { id: "other" }]),
    );
    const next = makeDoc([
      { id: "size", resolvedType: "STRING", value: "12px" },
      { id: "gap", resolvedType: "STRING", value: alias("size") },
      { id: "other", value: 2 },
    ]);
    const { ops, report } = await planFor(fake, next);
    expect(report.skipped.map((entry) => [entry.id, entry.source])).toEqual([
      ["size", "file"],
      ["gap", "file"],
    ]);
    expect(report.skipped[0]?.reason).toMatch(/FLOAT in this file but STRING in the export/);
    expect(ops.every((op) => !("id" in op) || op.id === "other")).toBe(true);
  });

  it("skips the alias in one mode when its target is skipped, and keeps the rest", async () => {
    const fake = new FakeFigma();
    await importOk(
      fake,
      makeDoc([
        { id: "tone", resolvedType: "FLOAT" },
        { id: "ink", resolvedType: "COLOR" },
      ]),
    );
    const red = { r: 1, g: 0, b: 0, a: 1 };
    const next = makeDoc([
      { id: "tone", resolvedType: "COLOR" },
      { id: "ink", resolvedType: "COLOR", valuesByMode: { light: red, dark: alias("tone") } },
    ]);
    expect(documentOf(next).variables).toHaveLength(2);
    const { ops, report } = await planFor(fake, next);
    expect(ops).toEqual([
      { kind: "setValue", id: "ink", collection: "theme", mode: "light", value: red },
    ]);
    expect(report.skipped.map((entry) => entry.id)).toEqual(["tone"]);
    expect(report.updated).toEqual([{ id: "ink", name: "ink", changes: ["value (Light)"] }]);
    expect(report.notes.join("\n")).toMatch(/"ink" keeps its Dark value.*--tone/);
  });

  it("does not create a variable whose name a stale one still holds", async () => {
    const fake = new FakeFigma();
    await importOk(fake, makeDoc([{ id: "old", name: "space/gap" }]));
    const { ops, report } = await planFor(fake, makeDoc([{ id: "new", name: "space/gap" }]));
    expect(report.skipped).toEqual([
      { id: "new", name: "space/gap", reason: expect.stringMatching(/--old/), source: "file" },
    ]);
    expect(report.stale).toEqual([{ id: "old", name: "space/gap" }]);
    expect(ops).toEqual([]);
  });

  it("never touches values in a mode the file does not carry", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const next = copy(vercelDark);
    for (const variable of next.variables)
      for (const [mode, value] of Object.entries(variable.valuesByMode))
        if (!isAlias(value) && typeof value === "number")
          variable.valuesByMode[mode] = (value as number) + 1;
    const { ops } = await planFor(fake, next);
    expect(ops.filter((op) => "mode" in op && op.mode === "light")).toEqual([]);
  });
});
