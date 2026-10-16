import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * apps/web has exactly one runtime: Next.js.
 *
 * Until 2026-10-16 it had two — the Next app production ran and a thin Vite +
 * TanStack Router preview that `pnpm dev` and every scaffold ran instead — so
 * new projects saw a plain preview, not the product. This fails the moment a
 * second frontend, its config or its toolchain comes back.
 */
const appRoot = path.resolve(__dirname, "../..");
const pkg = JSON.parse(readFileSync(path.join(appRoot, "package.json"), "utf8")) as {
  scripts: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};
const deps = { ...pkg.dependencies, ...pkg.devDependencies };

describe("apps/web — one runtime (Next.js)", () => {
  it("dev, build and start are Next", () => {
    expect(pkg.scripts.dev).toBe("node scripts/next.mjs dev");
    expect(pkg.scripts.build).toMatch(/(^|&& )next build$/);
    expect(pkg.scripts.start).toBe("node scripts/next.mjs start");
    const runner = readFileSync(path.join(appRoot, "scripts/next.mjs"), "utf8");
    expect(runner).toContain("next/dist/bin/next");
    expect(runner).toContain(".next/standalone");
    expect(runner).toMatch(/PORT \|\| "3001"/);
  });

  it("has no second build script or alias", () => {
    for (const [name, script] of Object.entries(pkg.scripts)) {
      expect(name, "build:next is gone — `build` is the one Next build").not.toBe("build:next");
      expect(script, `script "${name}"`).not.toMatch(/\bvite\b(?!st)/);
    }
  });

  it("carries no Vite or TanStack Router toolchain", () => {
    for (const name of [
      "vite",
      "@vitejs/plugin-react",
      "@tailwindcss/vite",
      "@rolldown/plugin-babel",
      "@tanstack/react-router",
      "@tanstack/router-plugin",
    ]) {
      expect(deps[name], name).toBeUndefined();
    }
  });

  it("has no Vite entry, config or second route tree", () => {
    for (const file of [
      "vite.config.ts",
      "vite.config.mts",
      "index.html",
      "src/main.tsx",
      "src/vite-env.d.ts",
      "src/vite-app",
      "tsconfig.app.json",
    ]) {
      expect(existsSync(path.join(appRoot, file)), `${file} should not exist`).toBe(false);
    }
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === "node_modules" ? [] : walk(full);
        return /\.(tsx?|mts)$/.test(entry.name) ? [full] : [];
      });
    for (const file of walk(path.join(appRoot, "src"))) {
      if (file.endsWith("one-runtime-contract.test.ts")) continue;
      const source = readFileSync(file, "utf8");
      expect(source, path.relative(appRoot, file)).not.toMatch(
        /from ["']@tanstack\/react-router["']|import\.meta\.env\.VITE_/,
      );
    }
  });

  it("type-checks every source file in one pass", () => {
    const tsconfig = readFileSync(path.join(appRoot, "tsconfig.json"), "utf8");
    expect(tsconfig).toContain('"src/**/*.tsx"');
    expect(tsconfig).not.toMatch(/"exclude": \[[^\]]*"src\/app"/);
    expect(pkg.scripts.typecheck).toBe("tsc --noEmit --pretty false");
  });
});
