import { describe, expect, it } from "vitest";
import { COMPONENTS, COMPONENTS_BY_SLUG } from "./components/registry";
import { PUBLISHED, type RenderRecord, stackblitzCandidates } from "./stackblitz-examples";
import { publishedVersions } from "./stackblitz-gate";
import rendered from "./stackblitz-rendered.generated.json";

// The two records the Open in StackBlitz gate reads. Both are written by
// scripts, not by hand: stackblitz-published.mjs, then stackblitz-render.mjs.

describe("stackblitz-published.generated.json", () => {
  it("lists the three packages the project installs, at exact versions", () => {
    expect(Object.keys(PUBLISHED.packages).sort()).toEqual([
      "@nebutra/icons",
      "@nebutra/tokens",
      "@nebutra/ui",
    ]);
    for (const pkg of Object.values(PUBLISHED.packages)) {
      expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/u);
    }
    expect(PUBLISHED.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
  });

  it("has the stylesheet and theme provider the template imports", () => {
    expect(PUBLISHED.packages["@nebutra/ui"]?.files).toContain("./styles.css");
    expect(PUBLISHED.packages["@nebutra/tokens"]?.entries["."]).toContain("ThemeProvider");
  });

  it("has an export list for every entry a component page imports from", () => {
    const ui = PUBLISHED.packages["@nebutra/ui"]?.entries ?? {};
    for (const entry of ["./components", "./layout", "./patterns", "./primitives"]) {
      expect(ui[entry]?.length ?? 0).toBeGreaterThan(0);
    }
    expect(ui["./primitives"]).toContain("Button");
  });
});

describe("stackblitz-rendered.generated.json", () => {
  const record = rendered as RenderRecord;

  it("was taken against the versions above; re-run stackblitz-render.mjs after a publish", () => {
    expect(record.versions).toEqual(publishedVersions(PUBLISHED));
  });

  it("keys every result by a registered page and a sha-256", () => {
    for (const [key, hash] of Object.entries(record.examples)) {
      expect(COMPONENTS_BY_SLUG.has(key.split("#")[0] ?? "")).toBe(true);
      expect(hash).toMatch(/^[0-9a-f]{64}$/u);
    }
    for (const key of Object.keys(record.failed)) {
      expect(record.examples[key]).toBeUndefined();
    }
  });

  // An edited snippet hides its own button, which is the point. A template
  // change hides every button at once; that should be loud, not silent.
  it("still matches the template the page posts; re-run stackblitz-render.mjs after changing it", () => {
    const current = COMPONENTS.flatMap((entry) => stackblitzCandidates(entry).candidates).filter(
      (candidate) => record.examples[candidate.key] === candidate.hash,
    );
    expect(current.length).toBeGreaterThan(0);
  });
});
