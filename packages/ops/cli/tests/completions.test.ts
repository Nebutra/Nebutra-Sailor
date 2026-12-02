import { describe, expect, it } from "vitest";
import { buildProgram } from "../src/program.js";
import { runCli } from "./helpers.js";

const registeredCommands = buildProgram({
  version: "0.0.0-test",
  isInteractive: false,
}).commands.map((command) => command.name());

describe("Completions Command", () => {
  it("should generate bash completions", async () => {
    const result = await runCli(["completions", "bash"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("_nebutra_completions");
    expect(result.stdout).toContain("complete -o bashdefault");
    expect(result.stdout).toContain("COMPREPLY");
    expect(result.stdout).not.toContain("undefined");
  });

  it("should generate zsh completions", async () => {
    const result = await runCli(["completions", "zsh"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("#compdef nebutra");
    expect(result.stdout).toContain("_nebutra()");
    expect(result.stdout).toContain("init:");
    expect(result.stdout).toContain("status:");
    expect(result.stdout).toContain("ui:");
    expect(result.stdout).not.toContain("undefined");
  });

  it("should generate fish completions", async () => {
    const result = await runCli(["completions", "fish"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("complete -c nebutra");
    expect(result.stdout).toContain("nebutra");
    expect(result.stdout.length).toBeGreaterThan(100);
    expect(result.stdout).not.toContain("undefined");
  });

  it("should show help for completions command", async () => {
    const result = await runCli(["completions", "--help"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("Generate");
  });

  it("bash completions should include known commands and subcommand completions", async () => {
    const result = await runCli(["completions", "bash"]);

    for (const command of registeredCommands) {
      expect(result.stdout).toContain(command);
    }
    expect(result.stdout).toContain("list inspect apply");
    expect(result.stdout).toContain("schema preview list pull");
    expect(result.stdout).toContain("search component validate migrate");
    expect(result.stdout).toContain("init apply palette sync verify");
    expect(result.stdout).toContain("app package route component");
    expect(result.stdout).toContain("--preset --only --no-build");

    // There is no `preset` subcommand (a preset is what `apply --preset` takes);
    // a description may say the word, a subcommand slot may not.
    expect(result.stdout).not.toMatch(/-a\s+["']?preset\b/);
    expect(result.stdout).not.toMatch(/__fish_seen_subcommand_from[^"]*\bpreset\b/);
  });

  it("zsh completions should include command descriptions and Apache-2.0 license wording", async () => {
    const result = await runCli(["completions", "zsh"]);

    expect(result.stdout).toContain("Initialize a Nebutra project");
    expect(result.stdout).toContain("AI provider and gateway");
    expect(result.stdout).toContain("capability readiness");
    expect(result.stdout).toContain("Record a support/billing license key locally");
    expect(result.stdout).toContain('_values "theme subcommand" list inspect apply');
    expect(result.stdout).toContain('_values "studio subcommand" schema preview list pull');
    expect(result.stdout).toContain('_values "ui subcommand" search component validate migrate');
    expect(result.stdout).toContain('_values "brand subcommand" init apply palette sync verify');
    expect(result.stdout).toContain('_values "generate subcommand" app package route component');
    expect(result.stdout).toContain('_values "admin subcommand" staff');
  });

  it("fish completions should include all subcommands and nested actions", async () => {
    const result = await runCli(["completions", "fish"]);

    for (const command of registeredCommands) {
      expect(result.stdout).toContain(command);
    }
    expect(result.stdout).toContain("Record a support/billing license key locally");
    expect(result.stdout).toContain('__fish_seen_subcommand_from theme" -f -a "apply"');
    expect(result.stdout).toContain('__fish_seen_subcommand_from studio" -f -a "pull"');
    expect(result.stdout).toContain('__fish_seen_subcommand_from ui" -f -a "search"');
    expect(result.stdout).toContain('__fish_seen_subcommand_from brand" -f -a "palette"');
    expect(result.stdout).toContain('__fish_seen_subcommand_from generate" -f -a "package"');
    expect(result.stdout).toContain('__fish_seen_subcommand_from admin" -f -a "staff"');
    expect(result.stdout).toContain('__fish_seen_subcommand_from apply" -f -a "--preset"');

    // There is no `preset` subcommand (a preset is what `apply --preset` takes);
    // a description may say the word, a subcommand slot may not.
    expect(result.stdout).not.toMatch(/-a\s+["']?preset\b/);
    expect(result.stdout).not.toMatch(/__fish_seen_subcommand_from[^"]*\bpreset\b/);
  });
});
