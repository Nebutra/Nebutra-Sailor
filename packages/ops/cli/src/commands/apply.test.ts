import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { encodePreset } from "@nebutra/tokens/preset";
import { Command } from "commander";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  findProjectRoot,
  mergePreset,
  readProjectPreset,
  registerApplyCommand,
  writeProjectPreset,
} from "./apply";

let root: string;
const originalCwd = process.cwd();
const project = () => {
  root = mkdtempSync(join(tmpdir(), "sailor-apply-"));
  mkdirSync(join(root, "packages/design/tokens"), { recursive: true });
  writeFileSync(join(root, "packages/design/tokens/package.json"), "{}");
  return root;
};
afterEach(() => {
  process.chdir(originalCwd);
  vi.restoreAllMocks();
  if (root) rmSync(root, { recursive: true, force: true });
});

describe("nebutra apply", () => {
  it("finds the project from anywhere inside it", () => {
    const dir = project();
    mkdirSync(join(dir, "apps/web/src"), { recursive: true });
    expect(findProjectRoot(join(dir, "apps/web/src"))).toBe(dir);
  });

  it("writes one file, the code, and reads the same preset back", () => {
    const dir = project();
    const result = writeProjectPreset(dir, { base: "linear", brandColor: "#7c3aed", radius: "lg" });
    const file = join(dir, "packages/design/tokens/project/preset");
    expect(readFileSync(file, "utf8").trim()).toBe(result.code);
    expect(readProjectPreset(dir)).toEqual({ base: "linear", brandColor: "#7c3aed", radius: "lg" });
  });

  it("returns to factory by removing the file", () => {
    const dir = project();
    writeProjectPreset(dir, { base: "linear" });
    writeProjectPreset(dir, { base: "factory" });
    expect(existsSync(join(dir, "packages/design/tokens/project/preset"))).toBe(false);
  });

  it("--only fonts keeps the colours, --only theme keeps the faces", () => {
    const current = {
      base: "linear" as const,
      brandColor: "#7c3aed",
      tintLogo: true,
      sans: "Inter" as const,
    };
    const next = { base: "stripe" as const, sans: "Manrope" as const };
    expect(mergePreset(current, next, "fonts")).toEqual({
      base: "linear",
      brandColor: "#7c3aed",
      tintLogo: true,
      sans: "Manrope",
    });
    expect(mergePreset(current, next, "theme")).toEqual({ base: "stripe", sans: "Inter" });
  });

  it("--only theme applies tintLogo parity with full apply", () => {
    const current = { base: "factory" as const, sans: "Geist" as const };
    const next = { base: "linear" as const, tintLogo: true, sans: "Inter" as const };
    expect(mergePreset(current, next, "theme")).toEqual({
      base: "linear",
      tintLogo: true,
      sans: "Geist",
    });
  });

  it("respects global --format json on the root program", async () => {
    const dir = project();
    process.chdir(dir);

    const program = new Command();
    program.option("--format <type>", "Output format");
    registerApplyCommand(program);

    let stdout = "";
    vi.spyOn(console, "log").mockImplementation((msg?: unknown) => {
      stdout += `${String(msg ?? "")}\n`;
    });

    await program.parseAsync(["--format", "json", "apply", "--preset", "linear", "--no-build"], {
      from: "user",
    });
    expect(JSON.parse(stdout)).toEqual({
      code: encodePreset({ base: "linear" }),
      preset: { base: "linear" },
    });
  });
});
