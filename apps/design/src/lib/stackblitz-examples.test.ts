import { describe, expect, it } from "vitest";
import { COMPONENTS_BY_SLUG } from "./components/registry";
import { stackblitzProject } from "./stackblitz";
import {
  PUBLISHED,
  projectHash,
  type RenderRecord,
  stackblitzCandidates,
  stackblitzExamples,
} from "./stackblitz-examples";
import { publishedVersions } from "./stackblitz-gate";

const button = COMPONENTS_BY_SLUG.get("button");
if (!button) throw new Error("button is registered");
const versions = publishedVersions(PUBLISHED);

describe("stackblitzCandidates", () => {
  const { candidates, hidden } = stackblitzCandidates(button);
  const affixes = candidates.find((candidate) => candidate.id === "affixes");

  it("builds a project for an example the published packages can render", () => {
    expect(affixes?.key).toBe("button#affixes");
    expect(affixes?.input.name).toBe("button-affixes");
    expect(affixes?.input.title).toBe("Button: Prefix and suffix");
    expect(affixes?.input.description).toMatch(/\/components\/button#affixes\.$/u);
    expect(affixes?.input.app).toContain('import { ArrowRight, Plus } from "@nebutra/icons";');
  });

  it("says why the others are not offered", () => {
    expect(hidden).toContainEqual({
      id: "loading-disabled",
      reason: "unbound",
      detail: "isSaving",
    });
  });

  it("hashes the same project the browser rebuilds from the input", () => {
    if (!affixes) throw new Error("affixes is a candidate");
    expect(projectHash(stackblitzProject({ ...affixes.input, versions }))).toBe(affixes.hash);
    expect(
      projectHash(stackblitzProject({ ...affixes.input, app: `${affixes.input.app}\n`, versions })),
    ).not.toBe(affixes.hash);
  });
});

describe("stackblitzExamples", () => {
  const { candidates } = stackblitzCandidates(button);
  const affixes = candidates.find((candidate) => candidate.id === "affixes");
  if (!affixes) throw new Error("affixes is a candidate");
  const record = (over: Partial<RenderRecord>): RenderRecord => ({
    checked: "2026-11-04",
    versions,
    examples: { "button#affixes": affixes.hash },
    failed: {},
    ...over,
  });

  it("offers only the projects that rendered, as they are now", () => {
    const { examples, hidden } = stackblitzExamples(button, { rendered: record({}) });
    expect(examples.map((example) => example.id)).toEqual(["affixes"]);
    expect(hidden).toContainEqual({ id: "variants", reason: "unrendered" });
  });

  it("offers nothing once the snippet changes after the render check", () => {
    const stale = record({ examples: { "button#affixes": "0".repeat(64) } });
    expect(stackblitzExamples(button, { rendered: stale }).examples).toEqual([]);
  });

  it("offers nothing when the check ran against other versions", () => {
    const other = record({ versions: { ...versions, "@nebutra/ui": "0.0.1" } });
    expect(stackblitzExamples(button, { rendered: other }).examples).toEqual([]);
  });

  it("passes the reason a project failed through", () => {
    const failed = record({ examples: {}, failed: { "button#affixes": "TypeError: boom" } });
    expect(stackblitzExamples(button, { rendered: failed }).hidden).toContainEqual({
      id: "affixes",
      reason: "unrendered",
      detail: "TypeError: boom",
    });
  });
});
