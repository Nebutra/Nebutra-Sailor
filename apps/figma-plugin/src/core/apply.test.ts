import { describe, expect, it } from "vitest";
import linear from "../__fixtures__/linear.figma.json";
import vercel from "../__fixtures__/vercel.figma.json";
import vercelLight from "../__fixtures__/vercel.light.figma.json";
import { FakeFigma } from "../test/fake-figma";
import { alias, importInto, importOk, makeDoc } from "../test/harness";
import { NAMESPACE } from "./snapshot";

describe("apply: a fresh import", () => {
  it("builds both collections with every variable, value, alias and tag", async () => {
    const fake = new FakeFigma();
    const result = await importOk(fake, vercel);
    expect(result.failed).toEqual([]);
    expect(
      fake.live().map((collection) => [collection.name, collection.modes.map((mode) => mode.name)]),
    ).toEqual([
      ["Base", ["Value"]],
      ["Theme", ["Light", "Dark"]],
    ]);
    const total = fake.live().reduce((sum, collection) => sum + collection.variables.length, 0);
    expect(total).toBe(vercel.variables.length);

    const primary = fake.variable("Theme", "shadcn/primary");
    expect(primary?.getSharedPluginData(NAMESPACE, "cssVar")).toBe("primary");
    expect(primary?.codeSyntax).toEqual({ WEB: "hsl(var(--primary))" });
    expect(primary?.scopes).toEqual(["ALL_FILLS", "STROKE_COLOR", "EFFECT_COLOR"]);
    expect(fake.valuesByName(primary).Light).toEqual({
      r: Math.fround(0.09),
      g: Math.fround(0.09),
      b: Math.fround(0.09),
      a: 1,
    });
    // A forward alias and an alias across collections both resolve.
    expect(fake.valuesByName(fake.variable("Theme", "brand/gradient/start"))).toEqual({
      Light: "-> shadcn/primary",
      Dark: "-> shadcn/primary",
    });
    expect(fake.valuesByName(fake.variable("Theme", "status/info")).Dark).toBe(
      "-> color/nebutra-blue/400",
    );

    const theme = fake.collection("Theme");
    expect(theme?.getSharedPluginData(NAMESPACE, "collection")).toBe("theme");
    expect(theme?.getSharedPluginData(NAMESPACE, "language")).toBe("vercel");
  });

  it("writes no alias before the last variable exists", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const calls = fake.writes();
    const lastCreate = calls.map((call) => call.startsWith("createVariable")).lastIndexOf(true);
    const firstAlias = calls.findIndex((call) => call.startsWith("setAlias"));
    expect(lastCreate).toBeGreaterThan(0);
    expect(firstAlias).toBeGreaterThan(lastCreate);
  });

  it("keeps every empty-scope variable hidden from pickers", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    expect(fake.variable("Base", "color/nebutra-blue/50")?.scopes).toEqual([]);
  });
});

describe("apply: running again", () => {
  it("makes no writes when nothing changed", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    fake.resetLog();
    const result = await importOk(fake, vercel);
    expect(fake.writes()).toEqual([]);
    expect(result.writes).toBe(0);
    expect(result.report.unchanged).toHaveLength(vercel.variables.length);
  });

  it("switches language in place and is then stable", async () => {
    const fake = new FakeFigma();
    await importOk(fake, vercel);
    const ids = fake
      .live()
      .flatMap((collection) => collection.variables.map((variable) => variable.id));
    const result = await importOk(fake, linear);
    expect(result.failed).toEqual([]);
    expect(fake.collection("Theme")?.getSharedPluginData(NAMESPACE, "language")).toBe("linear");
    expect(
      fake.live().flatMap((collection) => collection.variables.map((variable) => variable.id)),
    ).toEqual(ids);
    const brand = fake.variable("Theme", "brand/primary");
    const values = fake.valuesByName(brand);
    expect(values.Light).toEqual(values.Dark);

    fake.resetLog();
    await importOk(fake, linear);
    expect(fake.writes()).toEqual([]);
  });

  it("survives an alias chain that reverses direction between imports", async () => {
    const fake = new FakeFigma();
    await importOk(
      fake,
      makeDoc([{ id: "a", value: alias("c") }, { id: "b", value: alias("a") }, { id: "c" }]),
    );
    fake.resetLog();
    const result = await importOk(
      fake,
      makeDoc([{ id: "a", value: alias("b") }, { id: "b", value: alias("c") }, { id: "c" }]),
    );
    expect(result.failed).toEqual([]);
    expect(fake.valuesByName(fake.variable("Theme", "a"))).toEqual({ Light: "-> b", Dark: "-> b" });
    // Ordered so that no write is refused and retried: four alias writes, four calls.
    expect(fake.writes("setAlias")).toHaveLength(4);
  });

  it("retries an alias Figma refused once the rest of the run has landed", async () => {
    const fake = new FakeFigma();
    let refusals = 1;
    fake.failWhen = (call) => call.startsWith("setAlias a Light") && refusals-- > 0;
    const result = await importOk(fake, makeDoc([{ id: "a", value: alias("b") }, { id: "b" }]));
    expect(result.failed).toEqual([]);
    expect(fake.valuesByName(fake.variable("Theme", "a")).Light).toBe("-> b");
  });
});

describe("apply: when Figma refuses", () => {
  it("stops before touching variables when the plan allows fewer modes, and leaves nothing behind", async () => {
    const fake = new FakeFigma({ modeLimit: 1 });
    const result = await importInto(fake, vercel);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.aborted).toMatch(/Dark.*Limited to 1 modes.*single mode/s);
    expect(fake.live()).toEqual([]);
    expect(fake.writes("createVariable ")).toEqual([]);
  });

  it("imports a single-mode file on that same plan", async () => {
    const fake = new FakeFigma({ modeLimit: 1 });
    const result = await importOk(fake, vercelLight);
    expect(result.failed).toEqual([]);
    expect(fake.collection("Theme")?.modes.map((mode) => mode.name)).toEqual(["Light"]);
  });

  it("removes a mode it added to an existing collection when the import stops", async () => {
    const fake = new FakeFigma({ modeLimit: 2 });
    await importOk(fake, vercelLight);
    const doc = makeDoc([{ id: "x" }], { modes: ["light", "dark"] });
    doc.collections[0]?.modes.push({ modeId: "a", name: "A" }, { modeId: "b", name: "B" });
    for (const variable of doc.variables)
      if (variable.collectionId === "base") Object.assign(variable.valuesByMode, { a: 1, b: 1 });
    const result = await importInto(fake, doc);
    expect(result.ok).toBe(false);
    expect(fake.collection("Base")?.modes.map((mode) => mode.name)).toEqual(["Value"]);
    expect(fake.collection("Theme")?.modes.map((mode) => mode.name)).toEqual(["Light"]);
  });

  it("records a variable Figma refuses and carries on with the rest", async () => {
    const fake = new FakeFigma();
    fake.failWhen = (call) => call === "createVariable Theme shadcn/ring";
    const result = await importOk(fake, vercel);
    expect(result.failed).toEqual([
      { id: "ring", name: "shadcn/ring", error: expect.stringMatching(/refused/) },
    ]);
    expect(result.report.created.map((entry) => entry.id)).not.toContain("ring");
    expect(result.report.created).toHaveLength(vercel.variables.length - 1);
    expect(fake.variable("Theme", "shadcn/primary")).toBeDefined();
  });

  it("reports an alias whose target could not be created", async () => {
    const fake = new FakeFigma();
    fake.failWhen = (call) => call === "createVariable Theme shadcn/primary";
    const result = await importOk(fake, vercel);
    const failed = result.failed.map((entry) => entry.id);
    expect(failed).toContain("primary");
    expect(failed).toContain("brand-gradient-start");
    expect(result.failed.find((entry) => entry.id === "brand-gradient-start")?.error).toMatch(
      /--primary/,
    );
  });
});
