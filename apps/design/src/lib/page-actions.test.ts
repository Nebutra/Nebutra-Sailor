import { brand } from "@nebutra/brand/metadata";
import { describe, expect, it } from "vitest";
import {
  askPrompt,
  chatGptUrl,
  claudeUrl,
  componentEditFiles,
  componentMarkdownPath,
  editUrl,
  MCP_PAGE,
  REPO_URL,
  siteUrl,
  templateMarkdownPath,
} from "./page-actions";
import { SITE_ORIGIN } from "./site";

describe("repository links", () => {
  it("composes the repository from the brand, the way the icon request link does", () => {
    expect(REPO_URL).toBe(`${brand.social.github.replace(/\/+$/u, "")}/${brand.name}-Sailor`);
    expect(REPO_URL).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+$/u);
  });

  it("opens a file in GitHub's editor on main", () => {
    expect(editUrl("apps/design/src/lib/components/demos/button.tsx")).toBe(
      `${REPO_URL}/edit/main/apps/design/src/lib/components/demos/button.tsx`,
    );
  });

  it("escapes path segments but keeps the slashes", () => {
    expect(editUrl("apps/design/src/app/(components)/components/[slug]/page.tsx")).toBe(
      `${REPO_URL}/edit/main/apps/design/src/app/(components)/components/%5Bslug%5D/page.tsx`,
    );
  });

  it("refuses a path that is not repo-relative", () => {
    expect(() => editUrl("/Users/me/repo/file.ts")).toThrow(/repo-relative/u);
    expect(() => editUrl("../outside.ts")).toThrow(/repo-relative/u);
  });
});

describe("component edit files", () => {
  const files = (overrides: Partial<Parameters<typeof componentEditFiles>[0]> = {}) =>
    componentEditFiles({
      slug: "accordion",
      sourceFile: "packages/design/ui/src/primitives/accordion.tsx",
      playground: true,
      guidance: true,
      exists: () => true,
      ...overrides,
    });

  it("lists the files a component page is built from, in page order", () => {
    expect(files()).toEqual([
      { label: "Playground", path: "apps/design/src/lib/components/docs/accordion.tsx" },
      { label: "Examples", path: "apps/design/src/lib/components/demos/accordion.tsx" },
      { label: "Guidance", path: "apps/design/src/lib/components/guidance-parts/accordion.ts" },
      { label: "Component source", path: "packages/design/ui/src/primitives/accordion.tsx" },
      { label: "Name and summary", path: "apps/design/src/lib/components/registry.ts" },
    ]);
  });

  it("points guidance at the shared file when the component has no file of its own", () => {
    const guidance = files({ exists: (path) => !path.includes("guidance-parts") }).find(
      (file) => file.label === "Guidance",
    );
    expect(guidance?.path).toBe("apps/design/src/lib/components/guidance.ts");
  });

  it("leaves out the sections the page does not render", () => {
    const labels = files({ playground: false, guidance: false }).map((file) => file.label);
    expect(labels).toEqual(["Examples", "Component source", "Name and summary"]);
  });

  it("never lists a file that is not in the repository", () => {
    const labels = files({ exists: (path) => !path.includes("/demos/") }).map((file) => file.label);
    expect(labels).not.toContain("Examples");
  });
});

describe("markdown and assistant links", () => {
  it("serves a component's markdown at the page's URL with .md on the end", () => {
    expect(componentMarkdownPath("button")).toBe("/components/button.md");
    expect(() => componentMarkdownPath("../etc")).toThrow(/slug/u);
  });

  it("serves a template's markdown under its page", () => {
    expect(templateMarkdownPath("workplace")).toBe("/templates/workplace.md");
    expect(() => templateMarkdownPath("a/b")).toThrow(/slug/u);
  });

  it("makes site paths absolute on the site origin", () => {
    expect(siteUrl("/components/button.md")).toBe(`${SITE_ORIGIN}/components/button.md`);
    expect(() => siteUrl("components/button")).toThrow(/start with/u);
  });

  it("asks the assistant to read the markdown URL rather than pasting the page", () => {
    const url = `${SITE_ORIGIN}/components/button.md`;
    expect(askPrompt(url)).toBe(`Read ${url}, I want to ask questions about it.`);
  });

  it("prefills ChatGPT with search on, so it fetches the URL", () => {
    const href = new URL(chatGptUrl("Read https://x.test/a.md, ok?"));
    expect(href.origin).toBe("https://chatgpt.com");
    expect(href.searchParams.get("hints")).toBe("search");
    expect(href.searchParams.get("q")).toBe("Read https://x.test/a.md, ok?");
  });

  it("prefills a new Claude chat without sending it", () => {
    const href = new URL(claudeUrl("Read https://x.test/a.md, ok?"));
    expect(`${href.origin}${href.pathname}`).toBe("https://claude.ai/new");
    expect(href.searchParams.get("q")).toBe("Read https://x.test/a.md, ok?");
  });

  it("keeps the prefilled prompt short whatever the page", () => {
    const prompt = askPrompt(siteUrl(componentMarkdownPath("multiple-selector")));
    expect(claudeUrl(prompt).length).toBeLessThan(400);
    expect(chatGptUrl(prompt).length).toBeLessThan(400);
  });

  it("sends Connect via MCP to the setup page", () => {
    expect(MCP_PAGE).toBe("/develop/mcp");
  });
});
