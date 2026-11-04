import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CHANGELOG_PACKAGES,
  changelogs,
  type Inline,
  isDependencyOnly,
  parseChangelog,
  parseInline,
  releaseAnchor,
} from "@/lib/changelog";

/** Flattens inline nodes back to their visible text, for readable assertions. */
function textOf(nodes: readonly Inline[]): string {
  return nodes
    .map((node) =>
      node.type === "text" || node.type === "code" ? node.value : textOf(node.children),
    )
    .join("");
}

const DEPENDENCY_ONLY = `# @nebutra/ui

## 4.0.1

### Patch Changes

- Updated dependencies []:
  - @nebutra/tokens@4.0.1
  - @nebutra/brand@4.0.1

## 2.0.0

### Patch Changes

- Updated dependencies [[\`6162a58\`](https://github.com/Nebutra/Nebutra-Sailor/commit/6162a585df12b3cd924092d2db15e61f6af2f61e)]:
  - @nebutra/brand@2.0.0
`;

const EMPTY_RELEASES = `# @nebutra/icons

## 4.0.1

## 4.0.0

## 0.1.1

### Patch Changes

- Publish registry package metadata under the MIT license.
`;

const PARAGRAPHS = `# @nebutra/tokens

## 0.1.2

### Patch Changes

- Ship the MIT LICENSE file these packages have always declared but never included.

  Every one of these declares \`"license": "MIT"\` in its manifest, and npm shows
  that on the registry page.

  \`tests/architecture/release-surface.test.ts\` now asserts the LICENSE _file_
  exists, not just the manifest _field_.

- Updated dependencies []:
  - @nebutra/design-tokens@0.1.2
`;

const MINOR = `# @nebutra/ui

## 0.2.0

### Minor Changes

- [\`34bd161\`](https://github.com/Nebutra/Nebutra-Sailor/commit/34bd16140436c966896bf7a2276e8c20777c256f) Thanks [@TsekaLuk](https://github.com/TsekaLuk)! - Capability absorption — codename \`canvas\`.
  - **New \`@nebutra/tenant-store\`** (Step-0 governance): neutral lower layer —
    \`withTenantLock\` + \`InMemoryTenantStore\`.
  - **\`@nebutra/ui\`**: new \`NodeGraphCanvas\`.

  Multi-tenant isolation enforced throughout.

- [\`d0b0e62\`](https://github.com/Nebutra/Nebutra-Sailor/commit/d0b0e623a322e35f9ce2ae8d117e803b803b5e0b) - Dependency-direction governance.

### Patch Changes

- Updated dependencies [[\`d0b0e62\`](https://github.com/Nebutra/Nebutra-Sailor/commit/d0b0e623a322e35f9ce2ae8d117e803b803b5e0b)]:
  - @nebutra/graph-model@0.2.0
`;

describe("parseChangelog", () => {
  it("reads the package name from the title and keeps versions newest first", () => {
    const log = parseChangelog(DEPENDENCY_ONLY);
    expect(log.name).toBe("@nebutra/ui");
    expect(log.releases.map((release) => release.version)).toEqual(["4.0.1", "2.0.0"]);
  });

  it("turns an 'Updated dependencies' entry into version bumps, not prose", () => {
    const [latest, older] = parseChangelog(DEPENDENCY_ONLY).releases;
    expect(latest?.changes).toEqual([]);
    expect(latest?.dependencies).toEqual([
      { name: "@nebutra/tokens", version: "4.0.1" },
      { name: "@nebutra/brand", version: "4.0.1" },
    ]);
    expect(latest && isDependencyOnly(latest)).toBe(true);
    // The commit list inside the brackets is not a dependency.
    expect(older?.dependencies).toEqual([{ name: "@nebutra/brand", version: "2.0.0" }]);
  });

  it("keeps a release that has no notes at all, and says it has none", () => {
    const log = parseChangelog(EMPTY_RELEASES);
    expect(log.releases.map((release) => release.version)).toEqual(["4.0.1", "4.0.0", "0.1.1"]);
    const [empty] = log.releases;
    expect(empty?.changes).toEqual([]);
    expect(empty?.dependencies).toEqual([]);
    expect(empty?.kind).toBeNull();
    expect(empty && isDependencyOnly(empty)).toBe(false);
    expect(log.releases[2]?.kind).toBe("patch");
  });

  it("splits an entry into a one-line summary and the paragraphs under it", () => {
    const [release] = parseChangelog(PARAGRAPHS).releases;
    expect(release?.changes).toHaveLength(1);
    const change = release?.changes[0];
    expect(change?.kind).toBe("patch");
    expect(textOf(change?.summary ?? [])).toBe(
      "Ship the MIT LICENSE file these packages have always declared but never included.",
    );
    expect(change?.body.map((block) => block.type)).toEqual(["paragraph", "paragraph"]);
    const second = change?.body[1];
    expect(second?.type === "paragraph" && textOf(second.content)).toBe(
      "tests/architecture/release-surface.test.ts now asserts the LICENSE file exists, not just the manifest field.",
    );
    expect(release?.dependencies).toEqual([{ name: "@nebutra/design-tokens", version: "0.1.2" }]);
  });

  it("lifts the commit and the author out of a changesets prefix", () => {
    const [release] = parseChangelog(MINOR).releases;
    expect(release?.kind).toBe("minor");
    const [first, second] = release?.changes ?? [];
    expect(first?.commit).toEqual({
      hash: "34bd161",
      url: "https://github.com/Nebutra/Nebutra-Sailor/commit/34bd16140436c966896bf7a2276e8c20777c256f",
    });
    expect(first?.author).toEqual({ handle: "TsekaLuk", url: "https://github.com/TsekaLuk" });
    expect(textOf(first?.summary ?? [])).toBe("Capability absorption — codename canvas.");
    // A prefix without "Thanks" still yields the commit.
    expect(second?.commit?.hash).toBe("d0b0e62");
    expect(second?.author).toBeUndefined();
    expect(textOf(second?.summary ?? [])).toBe("Dependency-direction governance.");
  });

  it("keeps nested lists, joining each item's continuation lines", () => {
    const change = parseChangelog(MINOR).releases[0]?.changes[0];
    const [list, paragraph] = change?.body ?? [];
    expect(list?.type).toBe("list");
    if (list?.type !== "list") return;
    expect(list.items.map(textOf)).toEqual([
      "New @nebutra/tenant-store (Step-0 governance): neutral lower layer — withTenantLock + InMemoryTenantStore.",
      "@nebutra/ui: new NodeGraphCanvas.",
    ]);
    expect(paragraph?.type === "paragraph" && textOf(paragraph.content)).toBe(
      "Multi-tenant isolation enforced throughout.",
    );
  });

  it("files every change under the section it appeared in", () => {
    const [release] = parseChangelog(MINOR).releases;
    expect(release?.changes.map((change) => change.kind)).toEqual(["minor", "minor"]);
    expect(release?.dependencies).toEqual([{ name: "@nebutra/graph-model", version: "0.2.0" }]);
  });

  it("rejects a file without a package title rather than guessing one", () => {
    expect(() => parseChangelog("## 1.0.0\n")).toThrow(/title/);
  });
});

describe("parseInline", () => {
  it("reads code, strong, emphasis and links", () => {
    expect(parseInline("a `b` **c** _d_ [e](https://x.test/e)")).toEqual([
      { type: "text", value: "a " },
      { type: "code", value: "b" },
      { type: "text", value: " " },
      { type: "strong", children: [{ type: "text", value: "c" }] },
      { type: "text", value: " " },
      { type: "em", children: [{ type: "text", value: "d" }] },
      { type: "text", value: " " },
      { type: "link", href: "https://x.test/e", children: [{ type: "text", value: "e" }] },
    ]);
  });

  it("nests code inside strong and inside a link label", () => {
    expect(parseInline("**New `x`**")).toEqual([
      {
        type: "strong",
        children: [
          { type: "text", value: "New " },
          { type: "code", value: "x" },
        ],
      },
    ]);
    expect(parseInline("[`abc1234`](https://x.test/c)")).toEqual([
      { type: "link", href: "https://x.test/c", children: [{ type: "code", value: "abc1234" }] },
    ]);
  });

  it("keeps underscores inside words and unmatched markers as text", () => {
    expect(textOf(parseInline("snake_case_name and a lone * star"))).toBe(
      "snake_case_name and a lone * star",
    );
    expect(parseInline("snake_case_name")).toEqual([{ type: "text", value: "snake_case_name" }]);
  });

  it("never produces a link that is not http(s)", () => {
    const nodes = parseInline("[click](javascript:alert(1)) and [ok](https://x.test)");
    expect(nodes.filter((node) => node.type === "link")).toEqual([
      { type: "link", href: "https://x.test", children: [{ type: "text", value: "ok" }] },
    ]);
    expect(textOf(nodes)).toContain("click");
  });
});

describe("the bundled changelogs", () => {
  const REPO = path.resolve(__dirname, "../../../..");
  const DIRS: Record<string, string> = {
    "@nebutra/ui": "packages/design/ui",
    "@nebutra/tokens": "packages/design/tokens",
    "@nebutra/theme": "packages/design/theme",
    "@nebutra/icons": "packages/design/icons",
  };

  it("covers the four design packages, in a fixed order", () => {
    expect(CHANGELOG_PACKAGES).toEqual([
      "@nebutra/ui",
      "@nebutra/tokens",
      "@nebutra/theme",
      "@nebutra/icons",
    ]);
    expect(changelogs().map((log) => log.name)).toEqual([...CHANGELOG_PACKAGES]);
  });

  it("opens each package on the version its package.json declares", () => {
    for (const log of changelogs()) {
      const dir = DIRS[log.name];
      expect(dir, log.name).toBeDefined();
      const manifest = JSON.parse(
        readFileSync(path.join(REPO, dir ?? "", "package.json"), "utf8"),
      ) as { version: string };
      expect(log.releases[0]?.version, log.name).toBe(manifest.version);
    }
  });

  it("parses every release to a semver version with a unique anchor", () => {
    const anchors = new Set<string>();
    for (const log of changelogs()) {
      expect(log.releases.length, log.name).toBeGreaterThan(0);
      for (const release of log.releases) {
        expect(release.version).toMatch(/^\d+\.\d+\.\d+(?:-[\w.]+)?$/);
        const anchor = releaseAnchor(log.name, release.version);
        expect(anchors.has(anchor), anchor).toBe(false);
        anchors.add(anchor);
      }
    }
    expect(releaseAnchor("@nebutra/ui", "4.0.1")).toBe("ui-4-0-1");
  });
});
