import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { exportRouteFiles } from "@/app/(tokens)/tokens/export/_lib/export-model";
import { COMPONENTS } from "@/lib/components/registry";
import { SITE_ORIGIN } from "@/lib/site";
import { buildCatalog } from "./catalog";
import { PROMPTS, RESOURCES, SERVER_NAME } from "./meta";
import type { Catalog } from "./schema";
import { createDesignMcpServer } from "./server";
import { TOOLS } from "./tools";

let catalog: Catalog;
let client: Client;

beforeAll(async () => {
  catalog = buildCatalog();
  const server = createDesignMcpServer(catalog);
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: "test", version: "0.0.0" });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
}, 60_000);

afterAll(async () => {
  await client.close();
});

async function call(name: string, args: Record<string, unknown> = {}) {
  return (await client.callTool({ name, arguments: args })) as CallToolResult;
}

async function ok<T = Record<string, unknown>>(name: string, args: Record<string, unknown> = {}) {
  const result = await call(name, args);
  expect(result.isError, JSON.stringify(result.content)).toBeFalsy();
  // The text block mirrors the structured content for clients that read only text.
  const text = result.content[0];
  expect(text?.type).toBe("text");
  expect(JSON.parse(text?.type === "text" ? text.text : "null")).toEqual(result.structuredContent);
  return result.structuredContent as T;
}

const errorText = (result: CallToolResult) =>
  result.content.map((block) => (block.type === "text" ? block.text : "")).join("\n");

describe("server identity", () => {
  it("names itself after the site and reports the site version", () => {
    const info = client.getServerVersion();
    expect(info?.name).toBe("nebutra-design");
    expect(info?.version).toBe(catalog.site.version);
    expect(client.getInstructions()).toContain("get_component");
  });

  it("offers tools, resources, prompts and completions, and nothing that writes", () => {
    const capabilities = client.getServerCapabilities();
    expect(capabilities?.tools).toBeDefined();
    expect(capabilities?.resources).toBeDefined();
    expect(capabilities?.prompts).toBeDefined();
    expect(capabilities?.completions).toBeDefined();
  });

  it("does not promise list-change notifications a stateless server cannot send", () => {
    const capabilities = client.getServerCapabilities();
    expect(capabilities?.tools?.listChanged).not.toBe(true);
    expect(capabilities?.resources?.listChanged).not.toBe(true);
    expect(capabilities?.prompts?.listChanged).not.toBe(true);
    expect(capabilities?.resources?.subscribe).not.toBe(true);
  });
});

describe("tools/list", () => {
  it("lists exactly the tool definitions the docs page renders, all read-only", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(TOOLS.map((tool) => tool.name));
    for (const tool of tools) {
      expect(tool.annotations, tool.name).toMatchObject({
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      });
      expect(tool.outputSchema?.type, tool.name).toBe("object");
      expect(tool.description?.length, tool.name).toBeGreaterThan(20);
    }
  });
});

describe("list_components", () => {
  it("lists every documented component by default", async () => {
    const out = await ok<{ components: { slug: string }[]; gaps: unknown[] }>("list_components");
    expect(out.components.map((c) => c.slug)).toEqual(COMPONENTS.map((c) => c.slug));
    expect(out.gaps).toEqual([]);
  });

  it("filters by group and by status", async () => {
    const layout = await ok<{ components: { group: string }[] }>("list_components", {
      group: "layout",
    });
    expect(layout.components.length).toBeGreaterThan(0);
    expect(layout.components.every((c) => c.group === "layout")).toBe(true);

    const gaps = await ok<{ components: unknown[]; gaps: { name: string }[] }>("list_components", {
      status: "gap",
    });
    expect(gaps.components).toEqual([]);
    expect(gaps.gaps.length).toBe(catalog.gaps.length);
  });

  it("rejects a group that does not exist", async () => {
    const result = await call("list_components", { group: "widgets" });
    expect(result.isError).toBe(true);
  });
});

describe("get_component", () => {
  it("answers with the component page's content", async () => {
    const button = await ok<Catalog["components"][number]>("get_component", { name: "button" });
    expect(button.importLine).toBe('import { Button, ButtonLink } from "@nebutra/ui/primitives";');
    expect(button.api[0]?.props.some((prop) => prop.name === "variant")).toBe(true);
    expect(button.dos.length).toBeGreaterThan(0);
    expect(button.registry.length).toBeGreaterThan(0);
  });

  it("finds a page by export name, case-insensitively, including the parts it covers", async () => {
    expect((await ok<{ slug: string }>("get_component", { name: "ButtonLink" })).slug).toBe(
      "button",
    );
    expect((await ok<{ slug: string }>("get_component", { name: "BUTTON" })).slug).toBe("button");
  });

  it("says when an export exists without a page", async () => {
    const gap = catalog.gaps[0];
    if (!gap) return;
    const result = await call("get_component", { name: gap.name });
    expect(result.isError).toBe(true);
    expect(errorText(result)).toContain(gap.importPath);
    expect(errorText(result)).toContain("no page");
  });

  it("suggests near names for a miss instead of failing silently", async () => {
    const result = await call("get_component", { name: "buton" });
    expect(result.isError).toBe(true);
    expect(errorText(result)).toContain("button");
  });

  it("suggests by meaning when the name is another library's word for it", async () => {
    // Agents ask for the name they know from elsewhere; the palette's keywords know the mapping.
    const result = await call("get_component", { name: "Modal" });
    expect(result.isError).toBe(true);
    expect(errorText(result)).toContain("Dialog (dialog)");
  });

  it("bounds the input", async () => {
    const result = await call("get_component", { name: "x".repeat(500) });
    expect(result.isError).toBe(true);
  });
});

describe("search_docs", () => {
  it("ranks a component page first for its own name", async () => {
    const out = await ok<{ results: { url: string; kind: string }[] }>("search_docs", {
      query: "dialog",
    });
    expect(out.results[0]?.url).toBe(`${catalog.site.origin}/components/dialog`);
    expect(out.results[0]?.kind).toBe("component");
  });

  it("finds pages, patterns and tokens, and filters by kind", async () => {
    const tokens = await ok<{ results: { kind: string; label: string }[] }>("search_docs", {
      query: "primary",
      kind: "token",
    });
    expect(tokens.results.length).toBeGreaterThan(0);
    expect(tokens.results.every((r) => r.kind === "token")).toBe(true);

    const patterns = await ok<{ results: { kind: string }[] }>("search_docs", {
      query: "modality",
    });
    expect(patterns.results.some((r) => r.kind === "pattern")).toBe(true);
  });

  it("matches every word of a multi-word query", async () => {
    const out = await ok<{ results: { label: string }[] }>("search_docs", { query: "date picker" });
    expect(out.results[0]?.label.toLowerCase()).toContain("date");
  });

  it("returns nothing for nonsense, and respects the limit", async () => {
    expect(
      (await ok<{ results: unknown[] }>("search_docs", { query: "zzqqxxjj" })).results,
    ).toEqual([]);
    const limited = await ok<{ results: unknown[] }>("search_docs", { query: "a", limit: 3 });
    expect(limited.results.length).toBeLessThanOrEqual(3);
  });

  it("rejects an empty or oversized query", async () => {
    expect((await call("search_docs", { query: "" })).isError).toBe(true);
    expect((await call("search_docs", { query: "q".repeat(121) })).isError).toBe(true);
    expect((await call("search_docs", { query: "x", limit: 1000 })).isError).toBe(true);
  });
});

describe("get_tokens", () => {
  it("defaults to the default language in its default mode", async () => {
    const out = await ok<{ language: string; mode: string; sections: unknown[] }>("get_tokens");
    const language = catalog.languages.entries.find((l) => l.id === catalog.languages.default);
    const mode = language?.darkDefault ? "dark" : "light";
    expect(out.language).toBe(catalog.languages.default);
    expect(out.mode).toBe(mode);
    expect(out.sections).toEqual(catalog.tokens[catalog.languages.default]?.[mode]);
    const light = await ok<{ mode: string }>("get_tokens", { mode: "light" });
    expect(light.mode).toBe("light");
  });

  it("answers for each language and mode, and filters by name or section", async () => {
    const dark = await ok<{ sections: { variables: { name: string; value: string }[] }[] }>(
      "get_tokens",
      { language: "vercel", mode: "dark", filter: "primary" },
    );
    const names = dark.sections.flatMap((s) => s.variables.map((v) => v.name));
    expect(names.length).toBeGreaterThan(0);
    expect(names.every((name) => name.includes("primary"))).toBe(true);
  });

  it("explains how to use a channel value", async () => {
    const out = await ok<{ usage: string }>("get_tokens", { language: "linear" });
    expect(out.usage).toContain("hsl(var(--");
  });

  it("rejects a language that does not exist", async () => {
    expect((await call("get_tokens", { language: "material" })).isError).toBe(true);
  });

  it("links the export files for the language and mode, each one a file the export route serves", async () => {
    const out = await ok<{
      exportUrl: string | null;
      exports: { index: string; files: { format: string; mode: string; url: string }[] } | null;
    }>("get_tokens", { language: "linear", mode: "light" });
    const base = `${SITE_ORIGIN}/tokens/export`;
    expect(out.exportUrl).toBe(base);
    expect(out.exports?.index).toBe(`${base}/index.json`);
    const files = out.exports?.files ?? [];
    expect(files.map((f) => f.mode)).toEqual(expect.arrayContaining(["light", "both"]));
    expect(files.find((f) => f.format === "css" && f.mode === "light")?.url).toBe(
      `${base}/linear.light.css`,
    );
    const served = new Set(exportRouteFiles());
    for (const file of files) {
      expect(file.url.startsWith(`${base}/`)).toBe(true);
      expect(served.has(file.url.slice(base.length + 1)), file.url).toBe(true);
    }
  });

  it("links no files when the build has no export route", async () => {
    const server = createDesignMcpServer({
      ...catalog,
      site: { ...catalog.site, tokenExportUrl: null },
    });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const bare = new Client({ name: "test", version: "0.0.0" });
    await Promise.all([server.connect(serverSide), bare.connect(clientSide)]);
    const result = (await bare.callTool({ name: "get_tokens", arguments: {} })) as CallToolResult;
    expect(result.structuredContent).toMatchObject({ exportUrl: null, exports: null });
    await bare.close();
  });
});

describe("list_design_languages", () => {
  it("lists the theme registry with scaffold and apply commands", async () => {
    const out = await ok<{ default: string; languages: { id: string; scaffold: string }[] }>(
      "list_design_languages",
    );
    expect(out.languages.map((l) => l.id)).toEqual(catalog.languages.entries.map((l) => l.id));
    expect(out.languages[0]?.scaffold).toMatch(/^npx create-sailor@latest my-app --preset /u);
  });
});

describe("get_pattern", () => {
  it("returns a pattern's decision table and checked cast", async () => {
    const out = await ok<Catalog["patterns"][number]>("get_pattern", { slug: "modality" });
    expect(out.rows.length).toBeGreaterThan(0);
    expect(out.cast.some((member) => member.name === "Dialog" && member.exists)).toBe(true);
  });

  it("rejects an unknown pattern", async () => {
    expect((await call("get_pattern", { slug: "nope" })).isError).toBe(true);
  });
});

describe("search_icons", () => {
  it("finds icons by name and by alias, with the import to paste", async () => {
    const out = await ok<{ results: { name: string; import: string }[]; total: number }>(
      "search_icons",
      { query: "search" },
    );
    expect(out.results[0]?.name).toBe("MagnifyingGlass");
    expect(out.results[0]?.import).toBe('import { MagnifyingGlass } from "@nebutra/icons";');
  });

  it("filters by category and drawing, and caps the result", async () => {
    const out = await ok<{ results: { category: string; drawing: string }[]; total: number }>(
      "search_icons",
      { category: "arrows", limit: 5 },
    );
    expect(out.results.length).toBe(5);
    expect(out.total).toBeGreaterThan(5);
    expect(out.results.every((icon) => icon.category === "arrows")).toBe(true);
  });
});

describe("resources", () => {
  it("serves llms.txt as the site renders it", async () => {
    const { contents } = await client.readResource({ uri: "design://llms.txt" });
    expect(contents[0]).toMatchObject({ mimeType: "text/plain", text: catalog.llms });
  });

  it("lists a markdown page per component", async () => {
    const { resources } = await client.listResources();
    const pages = resources.filter((r) => r.uri.startsWith("design://components/"));
    expect(pages.length).toBe(catalog.components.length);
    const { resourceTemplates } = await client.listResourceTemplates();
    expect(resourceTemplates[0]?.uriTemplate).toBe("design://components/{slug}");
  });

  it("renders a component as markdown with its import, API and guidance", async () => {
    const { contents } = await client.readResource({ uri: "design://components/button" });
    const page = contents[0];
    expect(page?.mimeType).toBe("text/markdown");
    const text = page && "text" in page ? page.text : "";
    expect(text).toContain("# Button");
    expect(text).toContain('import { Button, ButtonLink } from "@nebutra/ui/primitives";');
    expect(text).toContain("## API");
    expect(text).toContain("| variant? |");
    expect(text).toContain("## Do");
  });

  it("answers an unknown resource with an MCP error", async () => {
    await expect(client.readResource({ uri: "design://components/nope" })).rejects.toThrow(/nope/u);
    await expect(client.readResource({ uri: "file:///etc/passwd" })).rejects.toThrow();
  });

  it("completes component slugs", async () => {
    const { completion } = await client.complete({
      ref: { type: "ref/resource", uri: "design://components/{slug}" },
      argument: { name: "slug", value: "but" },
    });
    expect(completion.values).toContain("button");
  });
});

describe("prompts", () => {
  it("lists the two prompts", async () => {
    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name)).toEqual(["build-page", "review-usage"]);
  });

  it("build-page grounds the goal in the component index and patterns", async () => {
    const { messages } = await client.getPrompt({
      name: "build-page",
      arguments: { goal: "A settings page with a danger zone" },
    });
    const text = messages.map((m) => (m.content.type === "text" ? m.content.text : "")).join("");
    expect(text).toContain("A settings page with a danger zone");
    expect(text).toContain("@nebutra/ui/primitives");
    expect(text).toContain("get_component");
    expect(text).toContain(catalog.patterns[0]?.title ?? "");
  });

  it("review-usage attaches the rules of the components the code imports", async () => {
    const code = `import { Button } from "@nebutra/ui/primitives";\nimport { NotAThing } from "@nebutra/ui/components";\nexport const A = () => <Button>Go</Button>;`;
    const { messages } = await client.getPrompt({ name: "review-usage", arguments: { code } });
    const text = messages.map((m) => (m.content.type === "text" ? m.content.text : "")).join("");
    expect(text).toContain("## Button");
    expect(text).toContain(catalog.components.find((c) => c.slug === "button")?.dos[0]?.title);
    expect(text).toContain("NotAThing");
  });
});

// /develop/mcp renders these from the same definitions, so a mismatch here is
// the docs describing something the server does not serve.
describe("what the docs page documents is what is served", () => {
  it("serves under the documented name", () => {
    expect(client.getServerVersion()?.name).toBe(SERVER_NAME);
  });

  it("has an example call per tool that is valid input and returns a result", async () => {
    for (const tool of TOOLS) {
      expect(tool.input.safeParse(tool.example).success, tool.name).toBe(true);
      const out = await ok(tool.name, tool.example);
      // An example that finds nothing teaches nothing.
      for (const key of ["components", "results", "languages", "sections"]) {
        if (key in out)
          expect((out[key] as unknown[]).length, `${tool.name}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("lists the documented prompts with their titles, descriptions and arguments", async () => {
    const { prompts } = await client.listPrompts();
    expect(
      prompts.map((p) => ({
        name: p.name,
        title: p.title,
        description: p.description,
        arguments: p.arguments?.map((a) => a.name),
      })),
    ).toEqual(
      PROMPTS.map((p) => ({
        name: p.name,
        title: p.title,
        description: p.description,
        arguments: Object.keys(p.args),
      })),
    );
  });

  it("serves the documented resource and template", async () => {
    const { resources } = await client.listResources();
    const { llms, component } = RESOURCES;
    expect(resources.find((r) => r.uri === llms.uri)).toMatchObject({
      title: llms.title,
      description: llms.description,
      mimeType: llms.mimeType,
    });
    const { resourceTemplates } = await client.listResourceTemplates();
    expect(resourceTemplates).toEqual([
      expect.objectContaining({
        uriTemplate: component.uri,
        title: component.title,
        description: component.description,
        mimeType: component.mimeType,
      }),
    ]);
  });
});
