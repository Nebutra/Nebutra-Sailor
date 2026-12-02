import { DEFAULT_LANGUAGE, getLanguageById, LANGUAGE_REGISTRY } from "@nebutra/theme/languages";
import type { Command } from "commander";
import { ExitCode } from "../utils/exit-codes";
import { logger } from "../utils/logger";

type OutputFormat = string | undefined;

function resolveFormat(
  options: {
    format?: string;
    opts?: () => { format?: string };
    optsWithGlobals?: () => { format?: string };
  },
  command?: Command,
): OutputFormat {
  const local = options.opts ? options.opts() : options;
  const global =
    command?.optsWithGlobals?.() ?? (options.optsWithGlobals ? options.optsWithGlobals() : local);
  return local.format ?? (global.format as string | undefined) ?? readFormatArg();
}

function readFormatArg(): OutputFormat {
  const equalsArg = process.argv.find((arg) => arg.startsWith("--format="));
  if (equalsArg) return equalsArg.slice("--format=".length);
  const index = process.argv.indexOf("--format");
  if (index >= 0) return process.argv[index + 1];
  return undefined;
}

function truncateWords(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  const limit = Math.max(1, maxLength - 1);
  const slice = normalized.slice(0, limit);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > Math.floor(limit * 0.5) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,:;.\s]+$/, "")}…`;
}

/** Design languages (Brand Package global swap). */
export function formatLanguageList(format: OutputFormat = "table"): string {
  const languages = LANGUAGE_REGISTRY.languages;

  if (format === "json") {
    return JSON.stringify(
      {
        version: LANGUAGE_REGISTRY.version,
        defaultLanguage: LANGUAGE_REGISTRY.defaultLanguage,
        count: languages.length,
        languages,
      },
      null,
      2,
    );
  }

  const idWidth = Math.max(10, ...languages.map((lang) => lang.id.length));
  const provesWidth = 44;
  const descWidth = 56;

  const lines = [
    `Nebutra design languages (${languages.length}) — global product chrome swap`,
    `Default: ${DEFAULT_LANGUAGE} (factory tokens; no skin)`,
    `Contract: roles.action → CTA; roles.brand → brand-mark; free elev/radii/zones`,
    "",
    ...languages.map((lang) => {
      const idCol = lang.id.padEnd(idWidth);
      const modeCol = (lang.darkDefault ? "dark" : "light").padEnd(5);
      const provesCol = truncateWords(lang.proves[0] ?? "", provesWidth).padEnd(provesWidth);
      const descCol = truncateWords(lang.description, descWidth);
      return `${idCol}  ${modeCol}  ${provesCol}  ${descCol}`;
    }),
  ];
  return lines.join("\n");
}

/** @deprecated Alias — moods catalog removed */
export function formatThemeList(format: OutputFormat = "table"): string {
  return formatLanguageList(format);
}

export function formatLanguageInspect(
  id: string,
  format: OutputFormat = "table",
): string | undefined {
  const lang = getLanguageById(id);
  if (!lang) return undefined;

  if (format === "json") {
    return JSON.stringify(lang, null, 2);
  }

  return [
    `${lang.name} (${lang.id}) — design language`,
    `Description: ${lang.description}`,
    `Dark default: ${lang.darkDefault}`,
    `Brand JSON: ${lang.brandPath ?? "(factory — none)"}`,
    `Skin CSS: ${lang.skinPath ?? "(factory — none)"}`,
    `Install: ${lang.install.command}`,
    `CSS import: ${lang.install.cssImport ?? "(clear data-brand)"}`,
    `Proves: ${lang.proves.join("; ")}`,
  ].join("\n");
}

export function formatThemeInspect(id: string, format: OutputFormat = "table"): string | undefined {
  return formatLanguageInspect(id, format);
}

export function registerThemeCommand(program: Command): void {
  const theme = program
    .command("theme")
    .description("Design languages (Brand Package global product chrome swap)");

  theme
    .command("list")
    .description("List design languages")
    .option("--format <type>", "Output format: json or table")
    .action((options, command: Command) => {
      console.log(formatLanguageList(resolveFormat(options, command)));
    });

  theme
    .command("inspect <id>")
    .description("Show a design language by id")
    .option("--format <type>", "Output format: json or table")
    .action((id, options, command: Command) => {
      const output = formatLanguageInspect(id, resolveFormat(options, command));
      if (!output) {
        logger.error(`Design language '${id}' not found. Run: nebutra theme list`);
        process.exit(ExitCode.NOT_FOUND);
      }
      console.log(output);
    });

  theme
    .command("apply <id>")
    .description("Apply a design language preset to this project")
    .option("--only <group>", "Change only one group of knobs: theme | fonts")
    .option("--no-build", "Write the preset without rebuilding the tokens")
    .option("--format <type>", "Output format: json or table")
    .action(
      async (
        id: string,
        options: { only?: string; build?: boolean; format?: string },
        command: Command,
      ) => {
        const lang = getLanguageById(id);
        if (!lang) {
          const validIds = LANGUAGE_REGISTRY.languages.map((entry) => entry.id).join(", ");
          logger.error(`Design language '${id}' not found. Valid languages: ${validIds}`);
          process.exit(ExitCode.NOT_FOUND);
        }
        const format = resolveFormat(options, command);
        const args = ["apply", "--preset", lang.id];
        if (options.only) args.push("--only", options.only);
        if (options.build === false) args.push("--no-build");
        if (format) args.push("--format", format);
        await program.parseAsync(args, { from: "user" });
      },
    );
}
