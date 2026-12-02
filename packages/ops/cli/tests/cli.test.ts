import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { resolveAppFilter } from "../src/commands/dev.js";
import { resolveTestFilter } from "../src/commands/test.js";
import { runCli, runCliInDir } from "./helpers.js";

const PKG_VERSION = (
  JSON.parse(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8"),
  ) as { version: string }
).version;

describe("CLI", () => {
  const tempDirs: string[] = [];

  async function makeTempDir(prefix: string): Promise<string> {
    const dir = join(tmpdir(), `${prefix}-${randomBytes(6).toString("hex")}`);
    await mkdir(dir, { recursive: true });
    tempDirs.push(dir);
    return dir;
  }

  afterEach(async () => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir) await rm(dir, { recursive: true, force: true });
    }
  });

  it("should output version with --version", async () => {
    const result = await runCli(["--version"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain(PKG_VERSION);
  });

  it("should show help text with current Silk-Refraction, Studio, and UI examples", async () => {
    const result = await runCli(["--help"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("Nebutra — the CLI for Sailor projects");
    expect(result.stdout).toContain("init");
    expect(result.stdout).toContain("status");
    expect(result.stdout).toContain("nebutra brand palette --primary=#0033FE --secondary=#0BF1C3");
    expect(result.stdout).toContain("nebutra theme inspect linear");
    expect(result.stdout).toContain("nebutra studio preview linear");
    expect(result.stdout).toContain("nebutra ui search button");
  });

  it("should show usage information when run without args", async () => {
    const result = await runCli([]);

    expect(result.stdout).toBeDefined();
    expect(result.stdout.length).toBeGreaterThan(0);
  });

  it("should handle init command with --help", async () => {
    const result = await runCli(["init", "--help"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("Initialize a Nebutra project");
  });

  it("should propagate global --yes to init command", async () => {
    const dir = await makeTempDir("nebutra-init-yes");
    await writeFile(join(dir, "package.json"), '{"name":"demo-app"}\n');

    const result = await runCliInDir(["--yes", "init", "--dry-run"], dir);
    expect(result.exitCode).toBe(10);
  });

  it("should handle status command with --help", async () => {
    const result = await runCli(["status", "--help"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("capability readiness");
  });

  it("should show error for unknown command", async () => {
    const result = await runCli(["nonexistent-command"]);

    expect(result.exitCode).toBeGreaterThan(0);
    expect(result.stderr.length > 0 || result.stdout.length > 0).toBe(true);
  });

  it("should list all available commands in help", async () => {
    const result = await runCli(["--help"]);

    expect(result.stdout).toContain("init");
    expect(result.stdout).toContain("status");
    expect(result.stdout).toContain("Commands:");
  });

  it("emits clean structured JSON from doctor --json and global --format json including Studio preset", async () => {
    const dir = await makeTempDir("nebutra-doctor-json");
    await writeFile(join(dir, "package.json"), '{"name":"demo-monorepo"}\n');
    await writeFile(join(dir, "nebutra.config.json"), '{"stack":"sailor-2026-09"}\n');
    await writeFile(join(dir, ".env.local"), "BETTER_AUTH_SECRET=test\n");

    const defaultResult = await runCliInDir(["doctor", "--json"], dir);
    expect(defaultResult.exitCode).toBe(0);
    const defaultPayload = JSON.parse(defaultResult.stdout) as {
      healthy: boolean;
      nodeVersion: string;
      preset: string;
      root: string;
      checks: Array<{ name: string; status: string }>;
    };
    expect(defaultPayload.healthy).toBe(true);
    expect(defaultPayload.preset).toBe("factory");
    expect(defaultPayload.checks.some((check) => check.name === "preset")).toBe(true);

    const presetDir = join(dir, "packages", "design", "tokens", "project");
    await mkdir(presetDir, { recursive: true });
    await writeFile(join(presetDir, "preset"), "linear\n");

    const formatResult = await runCliInDir(["--format", "json", "doctor"], dir);
    expect(formatResult.exitCode).toBe(0);
    const formatPayload = JSON.parse(formatResult.stdout) as {
      healthy: boolean;
      preset: string;
    };
    expect(formatPayload.healthy).toBe(true);
    expect(formatPayload.preset).toBe("linear");
  });

  it("maps dev and test --app filters to canonical workspace packages and rejects retired design-docs", () => {
    expect(resolveAppFilter("web")).toBe("@nebutra/web");
    expect(resolveAppFilter("auth")).toBe("@nebutra/auth-center");
    expect(resolveAppFilter("docs")).toBe("@nebutra/sailor-docs");
    expect(resolveAppFilter("sailor-docs")).toBe("@nebutra/sailor-docs");
    expect(resolveAppFilter("gateway")).toBe("@nebutra/gateway");
    expect(resolveAppFilter("design")).toBe("@nebutra/design");
    expect(resolveAppFilter("studio")).toBe("@nebutra/studio");
    expect(resolveAppFilter("idp")).toBe("@nebutra/idp");
    expect(resolveAppFilter("kcq")).toBe("@nebutra/kcq");
    expect(resolveAppFilter("kcq-docs")).toBe("@nebutra/kcq-docs");
    expect(() => resolveAppFilter("design-docs")).toThrow(/--app=design.*--app=sailor-docs/);

    expect(resolveTestFilter("gateway")).toBe("@nebutra/gateway");
    expect(resolveTestFilter("backends/gateway")).toBe("@nebutra/gateway");
    expect(resolveTestFilter("docs")).toBe("@nebutra/sailor-docs");
    expect(resolveTestFilter("sailor-docs")).toBe("@nebutra/sailor-docs");
    expect(resolveTestFilter("auth")).toBe("@nebutra/auth-center");
    expect(resolveTestFilter("design")).toBe("@nebutra/design");
    expect(resolveTestFilter("kcq")).toBe("@nebutra/kcq");
    expect(() => resolveTestFilter("design-docs")).toThrow(/--app=design.*--app=sailor-docs/);
  });

  it("updates root nebutra.config.json when running link and unlink inside apps/web", async () => {
    const root = await makeTempDir("nebutra-link-root");
    const webDir = join(root, "apps", "web");
    await mkdir(webDir, { recursive: true });
    await writeFile(join(root, "pnpm-workspace.yaml"), "packages:\n  - apps/*\n");
    await writeFile(join(root, "package.json"), '{"name":"monorepo-root","private":true}\n');
    await writeFile(join(webDir, "package.json"), '{"name":"@nebutra/web"}\n');

    const linkResult = await runCliInDir(["link", "proj_nested_123", "--format", "json"], webDir);
    expect(linkResult.exitCode).toBe(0);
    expect(existsSync(join(webDir, "nebutra.config.json"))).toBe(false);
    expect(existsSync(join(root, "nebutra.config.json"))).toBe(true);
    const linked = JSON.parse(readFileSync(join(root, "nebutra.config.json"), "utf8")) as {
      projectId?: string;
    };
    expect(linked.projectId).toBe("proj_nested_123");

    const unlinkResult = await runCliInDir(["unlink", "--format", "json"], webDir);
    expect(unlinkResult.exitCode).toBe(0);
    const unlinked = JSON.parse(readFileSync(join(root, "nebutra.config.json"), "utf8")) as {
      projectId?: string;
    };
    expect(unlinked.projectId).toBeUndefined();
  });

  it("propagates global --quiet and --format json to license status", async () => {
    const xdgDir = await makeTempDir("nebutra-license-xdg");
    const env = { ...process.env, XDG_CONFIG_HOME: xdgDir };

    const jsonMissing = await runCli(["--format", "json", "license", "status"], env);
    expect(jsonMissing.exitCode).toBe(3);
    expect(JSON.parse(jsonMissing.stdout)).toEqual({ active: false });

    const quietMissing = await runCli(["--quiet", "license", "status"], env);
    expect(quietMissing.exitCode).toBe(3);
    expect(quietMissing.stdout.trim()).toBe("");
  });
});
