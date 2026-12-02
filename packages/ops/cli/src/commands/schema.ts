import * as p from "@clack/prompts";
import type { Command } from "commander";
import pc from "picocolors";
import { EXIT_CODE_DESCRIPTIONS, ExitCode } from "../utils/exit-codes";
import { logger } from "../utils/logger";
import { readCliVersion } from "../utils/resolve-cli-package";
import { type CommandMeta, nebultraCommand } from "./metadata";

const EXIT_CODES: Record<string, string> = Object.fromEntries(
  Object.entries(EXIT_CODE_DESCRIPTIONS).map(([code, description]) => [code, description]),
);

export interface CommandSchema {
  name: string;
  description: string;
  usage?: string;
  arguments: Array<{
    name: string;
    description: string;
    required: boolean;
    variadic?: boolean;
  }>;
  options: Array<{
    flags: string;
    description: string;
    default?: string | boolean;
    required?: boolean;
    type?: string;
  }>;
  examples: Array<{
    command: string;
    description: string;
  }>;
  subcommands?: CommandSchema[];
  extensions?: Record<string, unknown>;
}

export interface FullSchema {
  name: string;
  version: string;
  description: string;
  usage: string;
  globalOptions: Array<{
    flags: string;
    description: string;
    required?: boolean;
    type?: string;
  }>;
  commands: CommandSchema[];
  exitCodes: Record<string, string>;
  timestamp: string;
}

function optionType(defaultValue: string | boolean | undefined, flags?: string): string {
  if (typeof defaultValue === "boolean") return "boolean";
  if (typeof defaultValue === "string") return "string";
  if (flags && !/[<[=]/.test(flags)) return "boolean";
  return "string";
}

export function metaToSchema(meta: CommandMeta): CommandSchema {
  const schema: CommandSchema = {
    name: meta.name,
    description: meta.description,
    usage: meta.usage,
    arguments: meta.arguments || [],
    options: (meta.options || []).map((option) => ({
      flags: option.flags,
      description: option.description,
      default: option.default,
      required: option.required ?? false,
      type: optionType(option.default, option.flags),
    })),
    examples: meta.examples || [],
    ...(meta.subcommands && meta.subcommands.length > 0
      ? { subcommands: meta.subcommands.map(metaToSchema) }
      : {}),
  };

  return schema;
}

function normalizePathSegments(
  commandArg: string | undefined,
  subcommandArgs: string[] = [],
): string[] {
  const raw = [commandArg, ...subcommandArgs].filter(
    (part): part is string => typeof part === "string" && part.trim().length > 0,
  );
  return raw.flatMap((part) => part.trim().split(/[.\s/]+/)).filter(Boolean);
}

function findCommandMeta(segments: string[]): {
  target: CommandMeta | null;
  parent: CommandMeta | null;
} {
  if (segments.length === 0) {
    return { target: null, parent: null };
  }

  let pool = nebultraCommand.subcommands || [];
  let current: CommandMeta | null = null;

  for (const segment of segments) {
    const found = pool.find((entry) => entry.name === segment);
    if (!found) {
      return { target: null, parent: current };
    }
    current = found;
    pool = found.subcommands || [];
  }

  return { target: current, parent: current };
}

export function getCommandSchema(
  commandName: string,
  subcommandNames: string[] = [],
): CommandSchema | null {
  const segments = normalizePathSegments(commandName, subcommandNames);
  const { target } = findCommandMeta(segments);

  if (!target) {
    return null;
  }

  return metaToSchema(target);
}

function getGlobalOptions() {
  return (nebultraCommand.options ?? []).map((option) => ({
    flags: option.flags,
    description: option.description,
    required: false,
    type: optionType(option.default, option.flags),
  }));
}

function getFullSchema(version: string): FullSchema {
  const subcommands = nebultraCommand.subcommands || [];

  return {
    name: nebultraCommand.name,
    version,
    description: nebultraCommand.description,
    usage: nebultraCommand.usage || "nebutra [command] [options]",
    globalOptions: getGlobalOptions(),
    commands: subcommands.map(metaToSchema),
    exitCodes: EXIT_CODES,
    timestamp: new Date().toISOString(),
  };
}

function listCommandNames(): string[] {
  const subcommands = nebultraCommand.subcommands || [];
  return subcommands.map((command) => command.name);
}

function outputJSON(data: unknown): void {
  process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
}

function isExitSignal(error: unknown): error is Error {
  return error instanceof Error && error.message.startsWith("EXIT:");
}

export async function schemaCommand(
  commandArg: string | undefined,
  options: Record<string, unknown>,
  subcommandArgs: string[] = [],
): Promise<void> {
  const isQuiet = options.quiet === true;
  const version = readCliVersion();

  try {
    if (options.all === true) {
      outputJSON(getFullSchema(version));
      process.exit(0);
    }

    if (options.list === true) {
      outputJSON(listCommandNames());
      process.exit(0);
    }

    if (options.exitCodes === true || options["exit-codes"] === true) {
      outputJSON(EXIT_CODES);
      process.exit(0);
    }

    const segments = normalizePathSegments(commandArg, subcommandArgs);
    if (segments.length > 0) {
      const { target, parent } = findCommandMeta(segments);

      if (!target) {
        if (!isQuiet) {
          logger.error(`Unknown command '${segments.join(" ")}'`);
          if (parent?.subcommands && parent.subcommands.length > 0) {
            logger.info(
              `Available subcommands for '${parent.name}': ${parent.subcommands.map((sub) => sub.name).join(", ")}`,
            );
          } else {
            logger.info(`Available commands: ${listCommandNames().join(", ")}`);
          }
        }
        process.exit(ExitCode.NOT_FOUND);
      }

      outputJSON(metaToSchema(target));
      process.exit(0);
    }

    if (!isQuiet) {
      p.intro(pc.bgCyan(pc.black(" nebutra schema ")));
      p.log.info(
        pc.cyan("Agent-friendly introspection of CLI commands, arguments, and value domains."),
      );
      p.log.message("");
      p.log.info(pc.bold("Usage:"));
      p.log.message(
        pc.dim("  nebutra schema --all                       Show full command tree as JSON"),
      );
      p.log.message(
        pc.dim(
          "  nebutra schema <command> [subcommand]      Show schema for a command or subcommand",
        ),
      );
      p.log.message(
        pc.dim("  nebutra schema --list                      List available command names"),
      );
      p.log.message(
        pc.dim("  nebutra schema --exit-codes                Show exit codes reference"),
      );
      p.log.message("");
      p.log.info(pc.bold("Example:"));
      p.log.message(pc.dim("  nebutra schema status"));
      p.log.message(pc.dim("  nebutra schema theme inspect"));
      p.log.message(pc.dim("  nebutra schema --all | jq '.commands[0]'"));
      p.outro(pc.cyan("All output is JSON for easy parsing by agents and automation tools."));
    }

    process.exit(0);
  } catch (error) {
    if (isExitSignal(error)) {
      throw error;
    }
    if (!isQuiet) {
      logger.error(error instanceof Error ? error.message : String(error));
    }
    process.exit(ExitCode.ERROR);
  }
}

export function registerSchemaCommand(program: Command): void {
  program
    .command("schema [command] [subcommands...]")
    .description("Show command schema and argument documentation (Agent-friendly JSON output)")
    .option("--all", "Show full schema for all commands")
    .option("--list", "List all available command names")
    .option("--exit-codes", "Show exit codes reference")
    .action(
      async (
        command: string | undefined,
        subcommands: string[] | undefined,
        options: Record<string, unknown>,
        cmd: Command,
      ) => {
        const globalOptions = cmd?.optsWithGlobals ? cmd.optsWithGlobals() : options;
        await schemaCommand(command, { ...globalOptions, ...options }, subcommands ?? []);
      },
    );
}
