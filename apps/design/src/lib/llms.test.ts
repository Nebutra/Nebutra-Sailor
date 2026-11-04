import { describe, expect, it } from "vitest";
import { COMPONENTS } from "@/lib/components/registry";
import { ECOSYSTEM } from "@/lib/ecosystem";
import { buildLlmsTxt } from "@/lib/llms";
import { navSections } from "@/lib/nav";
import { SITE_ORIGIN } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";
import { registryIndexUrl, registryItemUrl } from "@/lib/templates-registry";

const text = buildLlmsTxt();
const lines = text.split("\n");

/** The body of a `## ` section, up to the next one. */
function section(title: string): string {
  const start = text.indexOf(`\n## ${title}\n`);
  if (start === -1) return "";
  const end = text.indexOf("\n## ", start + 1);
  return text.slice(start, end === -1 ? undefined : end);
}

describe("llms.txt", () => {
  it("opens with the site name and a one-line summary, as the format asks", () => {
    expect(lines[0]).toMatch(/^# \S/);
    expect(lines[2]).toMatch(/^> \S/);
  });

  it("lists every documented component with an absolute link and its blurb", () => {
    for (const entry of COMPONENTS) {
      const link = `[${entry.name}](${SITE_ORIGIN}/components/${entry.slug})`;
      const line = lines.find((candidate) => candidate.includes(link));
      expect(line, entry.slug).toBeDefined();
      expect(line).toContain(entry.blurb);
    }
  });

  it("links every page the sidebar shows, once", () => {
    const pages = new Set(
      navSections()
        .filter((section) => section.group !== "map")
        .flatMap((section) => section.items)
        .filter((item) => !item.kind)
        .map((item) => `${SITE_ORIGIN}${item.href}`),
    );
    for (const url of pages) {
      expect(text.split(`(${url})`).length - 1, url).toBeGreaterThanOrEqual(1);
    }
  });

  it("states the status of every ecosystem item, planned ones included", () => {
    for (const item of ECOSYSTEM) {
      const line = lines.find((candidate) => candidate.includes(`**${item.name}**`));
      expect(line, item.id).toBeDefined();
      expect(line?.toLowerCase(), item.id).toContain(item.status);
    }
  });

  it("never links a planned item", () => {
    for (const item of ECOSYSTEM.filter((entry) => entry.status === "planned")) {
      const line = lines.find((candidate) => candidate.includes(`**${item.name}**`)) ?? "";
      expect(line, item.id).not.toMatch(/\]\(/);
    }
  });

  it("uses no relative URLs and ends with a newline", () => {
    expect(text).not.toMatch(/\]\(\//);
    expect(text.endsWith("\n")).toBe(true);
  });

  it("gives an agent the MCP endpoint itself, and the page that explains it", () => {
    const machine = text.slice(text.indexOf("## Machine-readable"));
    expect(machine).toContain(`(${SITE_ORIGIN}/mcp)`);
    expect(machine).toContain(`(${SITE_ORIGIN}/develop/mcp)`);
    const use = text.slice(text.indexOf("## Use it"), text.indexOf("## Design"));
    expect(use).toMatch(/MCP/);
  });

  it("lists this round's pages: templates, token export, MCP docs and the changelog", () => {
    for (const path of ["/templates", "/tokens/export", "/develop/mcp", "/changelog"]) {
      expect(text, path).toContain(`(${SITE_ORIGIN}${path})`);
    }
  });

  it("lists every Pro template after the ecosystem, each with its blurb", () => {
    const templates = section("Templates");
    expect(text.indexOf("\n## Templates\n")).toBeGreaterThan(text.indexOf("\n## Ecosystem\n"));
    for (const template of TEMPLATES) {
      const link = `[${template.title}](${SITE_ORIGIN}/templates/${template.slug})`;
      const line = templates.split("\n").find((candidate) => candidate.includes(link));
      expect(line, template.slug).toBeDefined();
      expect(line).toContain(template.blurb);
    }
  });

  it("tells an agent where the token files are and how they are named", () => {
    const tokens = section("Design tokens");
    expect(tokens).toContain(`(${SITE_ORIGIN}/tokens/export/index.json)`);
    expect(tokens).toContain(
      "`<lang>[.<mode>].{resolver.json|tokens.json|figma.json|tailwind.css|css}`",
    );
    expect(tokens).toContain(`(${SITE_ORIGIN}/tokens/export/linear.light.tokens.json)`);
    expect(tokens).toContain("#design-tokens");
  });

  it("points an agent at the Figma plugin for the .figma.json files", () => {
    expect(section("Design tokens")).toContain(
      `- Figma: the \`.figma.json\` files import as Figma Variables with the Figma plugin; setup at ${SITE_ORIGIN}/develop/figma.`,
    );
  });

  it("lists the templates registry with an add command built from the same URLs", () => {
    const machine = section("Machine-readable");
    const add = registryItemUrl(SITE_ORIGIN, "<template>");
    expect(machine).toContain(
      `- [Templates registry](${registryIndexUrl(SITE_ORIGIN)}): the Pro templates as a shadcn registry. Add one with \`npx shadcn@latest add ${add}\`.`,
    );
  });
});
