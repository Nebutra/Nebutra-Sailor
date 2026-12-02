import type { Command } from "commander";
import { describe, expect, it } from "vitest";
import { COMMAND_DESCRIPTIONS } from "../src/commands/completions.js";
import {
  type CommandMeta,
  createSailorCommand,
  nebultraCommand,
} from "../src/commands/metadata.js";
import { buildProgram } from "../src/program.js";

function extractLongFlag(flags: string): string | null {
  const match = /--[a-z0-9-]+/i.exec(flags);
  return match ? match[0] : null;
}

function assertMetaMatchesCommander(meta: CommandMeta, cmd: Command, pathPrefix: string): void {
  const commanderFlags = new Set(
    cmd.options.map((opt) => extractLongFlag(opt.flags)).filter((f): f is string => Boolean(f)),
  );

  for (const option of meta.options ?? []) {
    const longFlag = extractLongFlag(option.flags);
    expect(
      longFlag && commanderFlags.has(longFlag),
      `${pathPrefix}: metadata option '${option.flags}' is not registered on Commander`,
    ).toBe(true);
  }

  if (meta.subcommands && meta.subcommands.length > 0) {
    const metaSubByName = new Map(meta.subcommands.map((sub) => [sub.name, sub]));
    for (const subCmd of cmd.commands) {
      const subMeta = metaSubByName.get(subCmd.name());
      expect(
        subMeta,
        `${pathPrefix}: Commander subcommand '${subCmd.name()}' missing from metadata`,
      ).toBeDefined();
      if (subMeta) {
        assertMetaMatchesCommander(subMeta, subCmd, `${pathPrefix} ${subCmd.name()}`);
      }
    }
  }
}

describe("CLI metadata drift", () => {
  const program = buildProgram({ version: "0.0.0-test", isInteractive: false });

  it("keeps schema metadata aligned with the real Commander program", () => {
    const registeredCommands = program.commands.map((command) => command.name());
    const metadataCommands = (nebultraCommand.subcommands ?? []).map((command) => command.name);

    expect(metadataCommands).toEqual(registeredCommands);
  });

  it("validates local options and subcommands against Commander definitions", () => {
    const metaByName = new Map(
      (nebultraCommand.subcommands ?? []).map((command) => [command.name, command]),
    );

    for (const cmd of program.commands) {
      const meta = metaByName.get(cmd.name());
      expect(meta, `missing metadata for ${cmd.name()}`).toBeDefined();
      if (meta) {
        assertMetaMatchesCommander(meta, cmd, `nebutra ${cmd.name()}`);
      }
    }
  });

  it("provides completion descriptions for every registered top-level command", () => {
    for (const command of nebultraCommand.subcommands ?? []) {
      expect(
        COMMAND_DESCRIPTIONS[command.name],
        `missing COMMAND_DESCRIPTIONS entry for '${command.name}'`,
      ).toBeTruthy();
    }
  });

  it("documents create-sailor v2 flags and zero-question workflow", () => {
    const flags = (createSailorCommand.options ?? []).map((option) => option.flags).join(" ");
    for (const expected of [
      "--yes",
      "--preset",
      "--pm",
      "--git",
      "--no-git",
      "--install",
      "--no-install",
      "--dry-run",
      "--json",
    ]) {
      expect(flags).toContain(expected);
    }
    expect(createSailorCommand.description.toLowerCase()).toContain("zero-question");
  });
});
