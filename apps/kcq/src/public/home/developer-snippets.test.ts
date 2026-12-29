/** Every name the developer snippets and the agent replay show must exist in the pinned source. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error: plain ESM build helper without types.
import { resolveChartSource } from "../../../scripts/chart-source.mjs";
// @ts-expect-error: plain ESM build helper without types.
import { readFacts } from "../../../scripts/landing-source.mjs";
import { SNIPPETS } from "./developer-snippets";

const app = new URL("../../../", import.meta.url).pathname;
const source: string = resolveChartSource(app);
const read = (path: string) => readFileSync(resolve(source, path), "utf8");

describe("developer snippets", () => {
  it("import only what the packages export", () => {
    const agent = readFileSync(new URL("./examples/agent.ts", import.meta.url), "utf8");
    const code = [...SNIPPETS.map((snippet) => snippet.code), agent].join("\n");
    const manifest = JSON.parse(read("packages/vue/package.json"));
    const entry = read("packages/vue/src/index.ts");
    expect(entry).toMatch(/export \{ KlineWorkbench \}/);
    expect(entry).toContain("createMarketDataHost");
    expect(entry).toContain("MarketDataSource");
    expect(manifest.exports).toHaveProperty(["./style.css"]);
    expect(manifest.exports).toHaveProperty(["./agent"]);
    expect(read("packages/vue/src/agent.ts")).toContain("getChartAgentClient");
    const imports = [...code.matchAll(/['"](@363045841yyt\/[^'"\s]+)['"]/g)].map((match) => match[1]);
    const publishedImports = Object.keys(manifest.exports).map((key) =>
      key === "." ? manifest.name : `${manifest.name}/${key.slice(2)}`,
    );
    expect(imports.length).toBeGreaterThan(0);
    expect(imports.every((specifier) => publishedImports.includes(specifier))).toBe(true);
  });

  it("the agent replay uses registered tool names only", async () => {
    const pin = JSON.parse(readFileSync(resolve(app, "chart-source.json"), "utf8"));
    const facts = await readFacts(source, pin);
    const replay = readFileSync(new URL("./home-agent.vue", import.meta.url), "utf8");
    const names = [...replay.matchAll(/tool: "([a-z_]+)"/g)].map((m) => m[1]);
    expect(names).toEqual(["drawings_list", "drawings_write", "instruments_query", "comparisons_write"]);
    for (const name of names) expect(facts.tools.names).toContain(name);
  });
});
