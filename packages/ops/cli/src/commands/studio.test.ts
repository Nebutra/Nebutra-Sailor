import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { encodePreset, STUDIO_URL } from "@nebutra/tokens/preset";
import { Command } from "commander";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as credentialsStore from "../utils/credentials-store";
import { ExitCode } from "../utils/exit-codes";
import { logger } from "../utils/logger";
import { readProjectPreset, registerApplyCommand } from "./apply";
import { previewOf, readPresetArgument, registerStudioCommand } from "./studio";

class ExitSignal extends Error {
  constructor(public readonly code: number) {
    super(`process.exit(${code})`);
  }
}

describe("nebutra studio", () => {
  const tempDirs: string[] = [];
  const originalCwd = process.cwd();

  afterEach(() => {
    process.chdir(originalCwd);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  function makeSailorProject(): string {
    const dir = mkdtempSync(join(tmpdir(), "sailor-studio-proj-"));
    tempDirs.push(dir);
    mkdirSync(join(dir, "packages/design/tokens"), { recursive: true });
    writeFileSync(join(dir, "packages/design/tokens/package.json"), "{}");
    return dir;
  }

  async function runStudioCli(args: string[]): Promise<{
    exitCode: number;
    stdout: string;
    errors: string[];
  }> {
    const program = new Command();
    program.option("--format <type>", "Output format");
    registerStudioCommand(program);
    registerApplyCommand(program);

    let stdout = "";
    const errors: string[] = [];
    vi.spyOn(console, "log").mockImplementation((msg?: unknown) => {
      stdout += `${String(msg ?? "")}\n`;
    });
    vi.spyOn(logger, "error").mockImplementation((msg: string) => {
      errors.push(msg);
    });
    vi.spyOn(logger, "success").mockImplementation(() => {});
    vi.spyOn(process, "exit").mockImplementation(((code?: string | number | null) => {
      throw new ExitSignal(typeof code === "number" ? code : Number(code ?? 0));
    }) as never);

    try {
      await program.parseAsync(args, { from: "user" });
      return { exitCode: ExitCode.SUCCESS, stdout, errors };
    } catch (error) {
      if (error instanceof ExitSignal) {
        return { exitCode: error.code, stdout, errors };
      }
      throw error;
    }
  }

  it("reads a preset from JSON, a file, a code or a Studio link", () => {
    const json = '{"base":"linear","radius":"lg"}';
    expect(readPresetArgument(json)).toEqual({ base: "linear", radius: "lg" });

    const dir = mkdtempSync(join(tmpdir(), "sailor-studio-"));
    tempDirs.push(dir);
    const file = join(dir, "preset.json");
    writeFileSync(file, json);
    expect(readPresetArgument(file)).toEqual({ base: "linear", radius: "lg" });

    const preview = previewOf({ base: "linear", radius: "lg" });
    expect(readPresetArgument(preview.code)).toEqual({ base: "linear", radius: "lg" });
    expect(readPresetArgument(preview.reviewUrl)).toEqual({ base: "linear", radius: "lg" });
  });

  it("hands back the review link and both ways to apply", () => {
    const preview = previewOf({ base: "vercel" });
    expect(preview.code).toBe("vercel");
    expect(preview.reviewUrl).toBe(`${STUDIO_URL}?preset=vercel&proposed=1`);
    expect(preview.apply).toBe("nebutra studio pull vercel");
    expect(preview.create).toBe("npx create-sailor@latest my-app --preset vercel");
  });

  it("errors cleanly when studio pull is called without preset or --latest", async () => {
    const res = await runStudioCli(["studio", "pull"]);
    expect(res.exitCode).toBe(ExitCode.INVALID_ARGS);
    expect(res.errors.join("\n")).toContain(
      "Pass a preset (code, JSON, file, or Studio link) or --latest.",
    );
  });

  it("errors with PERMISSION_DENIED on studio pull --latest when unauthenticated", async () => {
    vi.spyOn(credentialsStore, "resolveAccessToken").mockResolvedValue(null);

    const res = await runStudioCli(["studio", "pull", "--latest"]);
    expect(res.exitCode).toBe(ExitCode.PERMISSION_DENIED);
    expect(res.errors.join("\n")).toContain(
      "Not logged in. Run `nebutra login` to pull your latest saved preset.",
    );
  });

  it("errors with NOT_FOUND on studio pull --latest when account has no saved presets", async () => {
    vi.spyOn(credentialsStore, "resolveAccessToken").mockResolvedValue({
      token: "tok_test",
      source: "env",
      expired: false,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ presets: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    const res = await runStudioCli(["studio", "pull", "--latest"]);
    expect(res.exitCode).toBe(ExitCode.NOT_FOUND);
    expect(res.errors.join("\n")).toContain("No saved looks yet. Save one in Sailor Studio.");
  });

  it("pulls the newest saved preset on studio pull --latest and respects global --format json", async () => {
    const projectDir = makeSailorProject();
    process.chdir(projectDir);

    vi.spyOn(credentialsStore, "resolveAccessToken").mockResolvedValue({
      token: "tok_test",
      source: "env",
      expired: false,
    });
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          presets: [
            {
              id: "p_newest",
              name: "Newest Look",
              code: "linear",
              source: "studio",
              updatedAt: "2026-10-02T00:00:00Z",
            },
            {
              id: "p_older",
              name: "Older Look",
              code: "vercel",
              source: "studio",
              updatedAt: "2026-10-01T00:00:00Z",
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchSpy);

    const res = await runStudioCli([
      "--format",
      "json",
      "studio",
      "pull",
      "--latest",
      "--no-build",
    ]);
    expect(res.exitCode).toBe(ExitCode.SUCCESS);

    const presetFile = join(projectDir, "packages/design/tokens/project/preset");
    expect(existsSync(presetFile)).toBe(true);
    expect(readProjectPreset(projectDir)).toEqual({ base: "linear" });

    const parsed = JSON.parse(res.stdout);
    expect(parsed).toEqual({
      code: encodePreset({ base: "linear" }),
      preset: { base: "linear" },
    });
  });
});
