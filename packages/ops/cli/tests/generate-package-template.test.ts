import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getPackageTemplate } from "../src/commands/generate";

describe("generate package template", () => {
  const files = getPackageTemplate("probe");

  it("extends a tsconfig that exists from packages/<category>/<name>", () => {
    const { extends: base } = JSON.parse(files["tsconfig.json"]!) as { extends: string };
    const repoRoot = path.resolve(import.meta.dirname, "../../../..");
    expect(existsSync(path.resolve(repoRoot, "packages/design/probe", base))).toBe(true);
  });

  it("ships a tsup config so `build` works out of the box", () => {
    expect(files["tsup.config.ts"]).toContain("src/index.ts");
  });

  it("takes tool versions from the workspace catalog", () => {
    const pkg = JSON.parse(files["package.json"]!) as { devDependencies: Record<string, string> };
    for (const v of Object.values(pkg.devDependencies)) expect(v).toBe("catalog:");
  });
});
