import { describe, expect, it } from "vitest";
import { entryHref } from "@/lib/showcase";
import { TEMPLATES, templateBySlug, templateFiles, templateUsage } from "@/lib/templates";
import { templateEditFiles, templateMarkdown, templateWriteLabel } from "@/lib/templates-markdown";
import { registryItemUrl, registryWrites, SYSTEM_VERSION } from "@/lib/templates-registry";
import TEMPLATE_SOURCES from "@/lib/templates-source.generated.json";

const ORIGIN = "https://design.test";
const SOURCES: Readonly<Record<string, string>> = TEMPLATE_SOURCES;

function template(slug: string) {
  const found = templateBySlug(slug);
  if (!found) throw new Error(`no template "${slug}"`);
  return found;
}

const render = (slug: string, released = true) =>
  templateMarkdown(template(slug), { origin: ORIGIN, sources: SOURCES, released });

describe("templateMarkdown", () => {
  const workplace = template("workplace");
  const md = render("workplace");

  it("opens with the page's title and blurb", () => {
    const lines = md.split("\n");
    expect(lines[0]).toBe("# Workplace template");
    expect(lines[2]).toBe(workplace.blurb);
    expect(md).toContain(`(${ORIGIN}/templates/workplace/preview)`);
  });

  it("gives the registry's add command and lists what it writes, as the page does", () => {
    expect(md).toContain(`npx shadcn@latest add ${registryItemUrl(ORIGIN, "workplace")}`);
    for (const write of registryWrites(workplace)) {
      expect(md).toContain(`- \`${write.target}\`: ${templateWriteLabel(write)}`);
    }
  });

  it("says the command stops at install only while the release is not on npm", () => {
    const minor = SYSTEM_VERSION.split(".").slice(0, 2).join(".");
    expect(render("workplace", false)).toContain(`@nebutra/ui ${minor}`);
    expect(render("workplace", false)).toMatch(/stops at the install step/);
    expect(md).not.toMatch(/stops at the install step/);
  });

  it("carries every file the page shows, whole, and the route that mounts it", () => {
    for (const name of templateFiles(workplace)) {
      expect(md).toContain(`### ${name}`);
      expect(md).toContain(SOURCES[name]);
    }
    const usage = templateUsage(workplace);
    expect(md).toContain(usage.code);
    expect(md).toContain(usage.file);
  });

  it("fences code with more backticks than the code holds", () => {
    const md = templateMarkdown(workplace, {
      origin: ORIGIN,
      sources: { ...SOURCES, [workplace.file]: "const a = `x`;\n// ```inner```" },
      released: true,
    });
    expect(md).toContain("````tsx\nconst a = `x`;\n// ```inner```\n````");
  });

  it("links each component it is built from to its page, absolute", () => {
    for (const use of workplace.uses) {
      const href = entryHref(use.id);
      expect(md).toContain(href ? `- [${use.name}](${ORIGIN}${href})` : `- ${use.name}`);
    }
    expect(md).not.toMatch(/\]\(\//);
  });

  it("renders every template, and refuses one whose source is missing", () => {
    for (const entry of TEMPLATES) {
      expect(render(entry.slug).startsWith(`# ${entry.title} template\n`), entry.slug).toBe(true);
    }
    expect(() =>
      templateMarkdown(workplace, { origin: ORIGIN, sources: {}, released: true }),
    ).toThrow(/source/);
  });
});

describe("templateEditFiles", () => {
  it("lists the template, its frame and the model, only where the file exists", () => {
    const files = templateEditFiles(template("workplace"), () => true);
    expect(files).toEqual([
      { label: "The template", path: "apps/design/src/templates/workplace.tsx" },
      { label: "The app frame", path: "apps/design/src/templates/app-frame.tsx" },
      { label: "Title, blurb and components", path: "apps/design/src/lib/templates.ts" },
    ]);
    const bare = TEMPLATES.find((entry) => entry.frame === "bare");
    if (bare) {
      const labels = templateEditFiles(bare, () => true).map((file) => file.label);
      expect(labels).not.toContain("The app frame");
    }
    expect(
      templateEditFiles(template("workplace"), (path) => !path.endsWith("frame.tsx")),
    ).toHaveLength(2);
  });
});
