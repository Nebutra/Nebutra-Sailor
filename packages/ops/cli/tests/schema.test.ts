import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildProgram } from "../src/program.js";
import { runCli } from "./helpers.js";

const PKG_VERSION = (
  JSON.parse(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8"),
  ) as { version: string }
).version;

describe("schema command", () => {
  const registeredCommands = buildProgram({
    version: "0.0.0-test",
    isInteractive: false,
  }).commands.map((command) => command.name());

  it("emits JSON command names with --list", async () => {
    const result = await runCli(["schema", "--list"]);

    expect(result.exitCode).toBe(0);

    const commandNames = JSON.parse(result.stdout) as string[];
    expect(commandNames).toEqual(registeredCommands);
  });

  it("emits all registered command schemas with real CLI version and recursive subcommands via --all", async () => {
    const result = await runCli(["schema", "--all"]);

    expect(result.exitCode).toBe(0);

    const schema = JSON.parse(result.stdout) as {
      version: string;
      commands: Array<{
        name: string;
        description: string;
        subcommands?: Array<{ name: string; subcommands?: Array<{ name: string }> }>;
      }>;
    };

    expect(schema.version).toBe(PKG_VERSION);
    expect(schema.commands.map((command) => command.name)).toEqual(registeredCommands);
    expect(schema.commands.find((command) => command.name === "ai")?.description).toContain(
      "gateway",
    );
    expect(schema.commands.find((command) => command.name === "status")?.description).toContain(
      "readiness",
    );

    const uiCmd = schema.commands.find((command) => command.name === "ui");
    expect(uiCmd?.subcommands?.map((sub) => sub.name)).toEqual([
      "search",
      "component",
      "validate",
      "migrate",
    ]);

    const aiCmd = schema.commands.find((command) => command.name === "ai");
    const providerCmd = aiCmd?.subcommands?.find((sub) => sub.name === "provider");
    expect(providerCmd?.subcommands?.map((sub) => sub.name)).toEqual(["list", "enable", "disable"]);
  });

  it("emits JSON for a specific command", async () => {
    const result = await runCli(["schema", "status"]);

    expect(result.exitCode).toBe(0);

    const schema = JSON.parse(result.stdout) as {
      name: string;
      description: string;
      options: Array<{ flags: string }>;
    };

    expect(schema.name).toBe("status");
    expect(schema.description).toContain("readiness");
    expect(schema.options.some((option) => option.flags.includes("--json"))).toBe(true);
  });

  it("resolves nested subcommands via positional arguments or dotted notation", async () => {
    const positional = await runCli(["schema", "theme", "inspect"]);
    expect(positional.exitCode).toBe(0);
    const inspectSchema = JSON.parse(positional.stdout) as {
      name: string;
      arguments: Array<{ name: string; required: boolean }>;
    };
    expect(inspectSchema.name).toBe("inspect");
    expect(inspectSchema.arguments).toEqual([
      expect.objectContaining({ name: "id", required: true }),
    ]);

    const dotted = await runCli(["schema", "ai.provider.enable"]);
    expect(dotted.exitCode).toBe(0);
    const enableSchema = JSON.parse(dotted.stdout) as {
      name: string;
      arguments: Array<{ name: string; variadic?: boolean }>;
    };
    expect(enableSchema.name).toBe("enable");
    expect(enableSchema.arguments).toEqual([
      expect.objectContaining({ name: "providers", variadic: true }),
    ]);
  });

  it("returns not-found for an unknown command or subcommand", async () => {
    const unknownTop = await runCli(["schema", "nonexistent-command", "--quiet"]);
    expect(unknownTop.exitCode).toBeGreaterThan(0);

    const unknownSub = await runCli(["schema", "theme", "nonexistent-sub", "--quiet"]);
    expect(unknownSub.exitCode).toBeGreaterThan(0);
  });
});
