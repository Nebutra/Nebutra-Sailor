import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { encodePreset } from "@nebutra/tokens/preset";
import { Command } from "commander";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExitCode } from "../utils/exit-codes";
import { logger } from "../utils/logger";
import { readProjectPreset, registerApplyCommand } from "./apply";
import { formatThemeInspect, formatThemeList, registerThemeCommand } from "./theme";

class ExitSignal extends Error {
  constructor(public readonly code: number) {
    super(`process.exit(${code})`);
  }
}

describe("theme command formatters and subcommands", () => {
  const tempDirs: string[] = [];
  const originalCwd = process.cwd();

  afterEach(() => {
    process.chdir(originalCwd);
    vi.restoreAllMocks();
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("formats design-language list as json for agents", () => {
    const json = formatThemeList("json");
    const parsed = JSON.parse(json);

    // Brand Package languages (not the retired mood catalog).
    const CORE_LANGUAGES = ["factory", "linear", "vercel", "stripe"];
    expect(parsed.count).toBe(parsed.languages.length);
    expect(parsed.count).toBeGreaterThanOrEqual(CORE_LANGUAGES.length);
    expect(parsed.defaultLanguage).toBe("factory");
    expect(parsed.languages.map((lang: { id: string }) => lang.id)).toEqual(
      expect.arrayContaining(CORE_LANGUAGES),
    );
    const factory = parsed.languages.find((lang: { id: string }) => lang.id === "factory");
    expect(factory?.install?.command).toBe("nebutra apply --preset factory");
  });

  it("pads table columns evenly and truncates long fields with ellipsis", () => {
    const table = formatThemeList("table");
    const rows = table.split("\n").slice(4);
    expect(rows.length).toBeGreaterThanOrEqual(4);

    // Every row starts with padded id + 2 spaces + 5-char mode + 2 spaces + 44-char proves + 2 spaces
    const descStartIndices = rows.map((row) => {
      const match = row.match(/^\S+\s+(?:dark|light)\s+.{44} {2}/);
      return match?.[0].length ?? -1;
    });
    expect(new Set(descStartIndices).size).toBe(1);
    expect(descStartIndices[0]).toBeGreaterThan(50);

    // Any truncated cell uses "…" instead of raw slice
    const rawJson = JSON.parse(formatThemeList("json"));
    const hasLongDescription = rawJson.languages.some(
      (lang: { description: string }) => lang.description.length > 56,
    );
    if (hasLongDescription) {
      expect(rows.some((row) => row.includes("…"))).toBe(true);
    }
  });

  it("formats inspect output for a known design language", () => {
    const json = formatThemeInspect("linear", "json");
    expect(json).toBeDefined();
    const parsed = JSON.parse(json as string);

    expect(parsed.id).toBe("linear");
    expect(parsed.kind).toBe("design-language");
    expect(parsed.install.command).toBe("nebutra apply --preset linear");
    expect(parsed.skinPath).toBeTruthy();
  });

  it("returns undefined when inspecting an unknown language", () => {
    expect(formatThemeInspect("missing", "json")).toBeUndefined();
  });

  it("validates unknown ids on theme apply with valid language list", async () => {
    const program = new Command();
    program.option("--format <type>", "Output format");
    registerThemeCommand(program);
    registerApplyCommand(program);

    const errors: string[] = [];
    vi.spyOn(logger, "error").mockImplementation((msg: string) => {
      errors.push(msg);
    });
    vi.spyOn(process, "exit").mockImplementation(((code?: string | number | null) => {
      throw new ExitSignal(typeof code === "number" ? code : Number(code ?? 0));
    }) as never);

    await expect(
      program.parseAsync(["theme", "apply", "unknown-theme"], { from: "user" }),
    ).rejects.toMatchObject({ code: ExitCode.NOT_FOUND });

    expect(errors.join("\n")).toContain("Valid languages:");
    expect(errors.join("\n")).toContain("linear");
    expect(errors.join("\n")).toContain("factory");
  });

  it("delegates theme apply <id> to apply and respects global --format json", async () => {
    const dir = mkdtempSync(join(tmpdir(), "sailor-theme-apply-"));
    tempDirs.push(dir);
    mkdirSync(join(dir, "packages/design/tokens"), { recursive: true });
    writeFileSync(join(dir, "packages/design/tokens/package.json"), "{}");
    process.chdir(dir);

    const program = new Command();
    program.option("--format <type>", "Output format");
    registerThemeCommand(program);
    registerApplyCommand(program);

    let stdout = "";
    vi.spyOn(console, "log").mockImplementation((msg?: unknown) => {
      stdout += `${String(msg ?? "")}\n`;
    });

    await program.parseAsync(["--format", "json", "theme", "apply", "linear", "--no-build"], {
      from: "user",
    });

    const presetFile = join(dir, "packages/design/tokens/project/preset");
    expect(existsSync(presetFile)).toBe(true);
    expect(readProjectPreset(dir)).toEqual({ base: "linear" });
    expect(JSON.parse(stdout)).toEqual({
      code: encodePreset({ base: "linear" }),
      preset: { base: "linear" },
    });
  });
});
