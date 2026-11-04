#!/usr/bin/env node
/**
 * What the published @nebutra packages export, for the Open in StackBlitz gate.
 *
 * A StackBlitz project installs @nebutra/ui, @nebutra/icons and
 * @nebutra/tokens from npm, not from this workspace, and the workspace source
 * runs ahead of the last publish. So an example only gets the button when
 * every name it uses is exported by the published version, from the entry the
 * site imports it from (see `src/lib/stackblitz-gate.ts`). This script asks
 * the registry for the latest versions, downloads their tarballs into fresh
 * temporary directories, and reads the runtime export list of each entry out
 * of the ESM files with the TypeScript parser. Nothing in a tarball is run.
 *
 * Re-run it after a publish, and commit the JSON it writes:
 *   node apps/design/scripts/stackblitz-published.mjs                 # print JSON
 *   node apps/design/scripts/stackblitz-published.mjs --write <path>  # path from repo root
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/** The entries the gate resolves names against, and the files the project template imports. */
const PACKAGES = {
  "@nebutra/icons": { entries: ["."], files: [] },
  "@nebutra/tokens": { entries: ["."], files: ["./styles.css"] },
  "@nebutra/ui": {
    entries: ["./components", "./layout", "./patterns", "./primitives"],
    files: ["./styles.css"],
  },
};

function npm(args, cwd) {
  return execFileSync("npm", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function target(exportsField, subpath) {
  const value = exportsField?.[subpath];
  if (typeof value === "string") return value;
  return value?.import ?? value?.default ?? null;
}

/** Runtime export names of one ESM file, following relative `export *`. */
function exportNames(file, seen = new Set()) {
  if (seen.has(file)) return [];
  seen.add(file);
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest);
  const names = [];
  const exported = (node) =>
    ts.canHaveModifiers(node) &&
    (ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  for (const node of source.statements) {
    if (ts.isExportDeclaration(node)) {
      if (node.isTypeOnly) continue;
      const clause = node.exportClause;
      if (clause && ts.isNamedExports(clause)) {
        for (const element of clause.elements) {
          if (!element.isTypeOnly) names.push(element.name.text);
        }
      } else if (clause && ts.isNamespaceExport(clause)) {
        names.push(clause.name.text);
      } else if (node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
        const specifier = node.moduleSpecifier.text;
        if (!specifier.startsWith(".")) {
          throw new Error(
            `${file}: export * from "${specifier}" cannot be listed from the tarball`,
          );
        }
        names.push(...exportNames(resolve(dirname(file), specifier), seen));
      }
    } else if (ts.isExportAssignment(node)) {
      names.push("default");
    } else if (ts.isVariableStatement(node) && exported(node)) {
      for (const declaration of node.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) names.push(declaration.name.text);
      }
    } else if (
      (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) &&
      exported(node) &&
      node.name
    ) {
      names.push(node.name.text);
    }
  }
  return names;
}

function readPackage(name, { entries, files }) {
  const version = JSON.parse(npm(["view", name, "version", "--json"]));
  const work = mkdtempSync(join(tmpdir(), "stackblitz-published-"));
  try {
    const tarballs = join(work, "tarball");
    const unpacked = join(work, "unpacked");
    mkdirSync(tarballs);
    mkdirSync(unpacked);
    const [packed] = JSON.parse(
      npm(["pack", `${name}@${version}`, "--json", "--pack-destination", tarballs]),
    );
    execFileSync("tar", ["-xzf", join(tarballs, packed.filename), "-C", unpacked]);
    const root = join(unpacked, "package");
    const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

    const out = { version, files: [], entries: {} };
    for (const subpath of files) {
      const file = target(manifest.exports, subpath);
      if (!file || !existsSync(join(root, file))) {
        throw new Error(`${name}@${version} has no file behind "${subpath}"`);
      }
      out.files.push(subpath);
    }
    for (const subpath of entries) {
      const file = target(manifest.exports, subpath);
      out.entries[subpath] =
        file && existsSync(join(root, file))
          ? [...new Set(exportNames(join(root, file)))].sort()
          : [];
    }
    return out;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const packages = {};
for (const [name, spec] of Object.entries(PACKAGES)) packages[name] = readPackage(name, spec);

const json = `${JSON.stringify(
  {
    checked: new Date().toISOString().slice(0, 10),
    registry: "https://registry.npmjs.org",
    packages,
  },
  null,
  2,
)}\n`;

const flag = process.argv.indexOf("--write");
if (flag === -1) {
  process.stdout.write(json);
} else {
  const path = process.argv[flag + 1];
  if (!path) {
    process.stderr.write(
      "stackblitz-published: --write needs a path (relative to the repo root)\n",
    );
    process.exit(2);
  }
  writeFileSync(resolve(ROOT, path), json);
  // The repo's JSON is Biome-formatted; match it so a re-run diffs on content only.
  execFileSync(join(ROOT, "node_modules/.bin/biome"), ["format", "--write", resolve(ROOT, path)], {
    stdio: "ignore",
  });
  const summary = Object.entries(packages)
    .map(([name, pkg]) => `${name}@${pkg.version}`)
    .join(", ");
  process.stdout.write(`stackblitz-published: ${summary} -> ${path}\n`);
}
