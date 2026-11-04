import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, matchesGlob, posix, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * sources.css is how an app's Tailwind finds the utility classes the components ask for. An app
 * that installs @nebutra/ui from npm gets `dist/` and the few `src/` paths in `files`, so a scan
 * of `src/` alone generates almost none of them: every primitive renders unstyled. These checks
 * read the globs the way Tailwind does (relative to the CSS file) and match them against what the
 * package ships, and against the workspace sources the monorepo apps compile.
 */

const PACKAGE_ROOT = resolve(__dirname, "../..");
const STYLES_DIR = "src/styles";
const SCRIPT = /\.(?:[cm]?js|jsx|ts|tsx)$/;
const NOT_SCANNED = /\.d\.[cm]?ts$|\.map$|\.(?:test|spec|stories)\.tsx?$/;

const manifest = JSON.parse(readFileSync(join(PACKAGE_ROOT, "package.json"), "utf8")) as {
  files: string[];
  exports: Record<string, string | Record<string, string>>;
};

/** Each `@source "<glob>"` in sources.css, as a glob relative to the package root. */
function sourceGlobs(): string[] {
  // Comments go, strings stay: a glob such as "../**/*.js" contains a `/*` of its own.
  const css = readFileSync(join(PACKAGE_ROOT, STYLES_DIR, "sources.css"), "utf8").replace(
    /("(?:[^"\\]|\\.)*")|\/\*[\s\S]*?\*\//g,
    (_match, string: string | undefined) => string ?? "",
  );
  return [...css.matchAll(/@source\s+"([^"]+)"\s*;/g)].map(([, glob]) =>
    posix.normalize(posix.join(STYLES_DIR, glob as string)),
  );
}

const globs = sourceGlobs();
const scanned = (file: string) => globs.some((glob) => matchesGlob(file, glob));

/** Every JS file an `import` condition points at, with `*` filled in. */
function exportedScripts(): string[] {
  return Object.values(manifest.exports)
    .flatMap((target) => (typeof target === "string" ? [target] : [target.import ?? ""]))
    .filter((target) => SCRIPT.test(target))
    .map((target) => target.replace(/^\.\//, "").replace("*", "example"));
}

function walk(path: string): string[] {
  const absolute = join(PACKAGE_ROOT, path);
  if (!existsSync(absolute)) return [];
  if (!statSync(absolute).isDirectory()) return [path];
  return readdirSync(absolute, { recursive: true, encoding: "utf8" }).map((entry) =>
    posix.join(path, entry.split("\\").join("/")),
  );
}

/** What `npm publish` ships that Tailwind could find classes in. */
function shippedScripts(): string[] {
  return manifest.files
    .flatMap(walk)
    .filter((file) => SCRIPT.test(file) && !NOT_SCANNED.test(file));
}

describe("sources.css", () => {
  it("registers at least one glob", () => {
    expect(globs.length).toBeGreaterThan(0);
  });

  it("scans every JS entry point the package exports", () => {
    const missed = exportedScripts().filter((file) => !scanned(file));
    expect(missed).toEqual([]);
  });

  it("scans the build's shared chunks, which sit at the root of dist", () => {
    expect(scanned("dist/chunk-ABC123.js")).toBe(true);
  });

  it("scans every script file the package ships", () => {
    const missed = shippedScripts().filter((file) => !scanned(file));
    expect(missed).toEqual([]);
  });

  it("still scans the sources the workspace apps compile", () => {
    for (const file of [
      "src/primitives/button.tsx",
      "src/primitives/split-button.tsx",
      "src/layout/app-shell.tsx",
      "src/tokens/components/split-button.ts",
    ]) {
      expect(scanned(file), file).toBe(true);
    }
  });
});
