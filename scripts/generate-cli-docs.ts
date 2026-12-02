#!/usr/bin/env node

/**
 * CLI Documentation Auto-Generator
 *
 * Generates Markdown reference documentation directly from the canonical CLI
 * metadata in `packages/ops/cli/src/commands/metadata.ts` — never from a
 * duplicated inline copy.
 *
 * Usage:
 *   tsx scripts/generate-cli-docs.ts [--output PATH] [--stdout] [--check]
 *
 * Default output: packages/ops/cli/CLI_REFERENCE.md
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { allCommands, type CommandMeta } from "../packages/ops/cli/src/commands/metadata";
import { EXIT_CODE_DESCRIPTIONS, ExitCode } from "../packages/ops/cli/src/utils/exit-codes";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const DEFAULT_OUTPUT = "packages/ops/cli/CLI_REFERENCE.md";

interface CliArgs {
  output: string;
  stdout: boolean;
  check: boolean;
}

function parseArgs(): CliArgs {
  const args = process.argv.slice(2);
  let output = DEFAULT_OUTPUT;
  let stdout = false;
  let check = false;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    const nextArg = args[i + 1];
    if (arg === "--output" && nextArg) {
      output = nextArg;
      i += 1;
    } else if (arg?.startsWith("--output=")) {
      output = arg.slice("--output=".length);
    } else if (arg === "--stdout") {
      stdout = true;
    } else if (arg === "--check") {
      check = true;
    }
  }

  return { output, stdout, check };
}

function escapePipes(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\|/g, "\\|");
}

function renderCommandSection(cmd: CommandMeta, parentPath = "", depth = 3): string {
  const fullName = parentPath ? `${parentPath} ${cmd.name}` : cmd.name;
  const heading = "#".repeat(Math.min(depth, 5));
  const lines: string[] = [`${heading} \`${fullName}\``, "", cmd.description, ""];

  if (cmd.usage) {
    lines.push("```bash", cmd.usage, "```", "");
  }

  if (cmd.arguments && cmd.arguments.length > 0) {
    lines.push(
      "| Argument | Required | Description |",
      "|----------|----------|-------------|",
      ...cmd.arguments.map(
        (arg) =>
          `| \`${arg.name}${arg.variadic ? "..." : ""}\` | ${arg.required ? "Yes" : "No"} | ${escapePipes(arg.description)} |`,
      ),
      "",
    );
  }

  if (cmd.options && cmd.options.length > 0) {
    lines.push(
      "| Option | Default | Description |",
      "|--------|---------|-------------|",
      ...cmd.options.map(
        (opt) =>
          `| \`${escapePipes(opt.flags)}\` | ${opt.default !== undefined ? `\`${String(opt.default)}\`` : "—"} | ${escapePipes(opt.description)} |`,
      ),
      "",
    );
  }

  if (cmd.examples && cmd.examples.length > 0) {
    lines.push("```bash");
    for (const ex of cmd.examples) {
      lines.push(`# ${ex.description}`, ex.command);
    }
    lines.push("```", "");
  }

  if (cmd.subcommands && cmd.subcommands.length > 0) {
    for (const sub of cmd.subcommands) {
      lines.push(renderCommandSection(sub, fullName, depth + 1));
    }
  }

  return lines.join("\n");
}

export function generateDocumentation(): string {
  const sections: string[] = [
    "# Nebutra Sailor CLI Reference",
    "",
    "> Auto-generated from `packages/ops/cli/src/commands/metadata.ts` via `pnpm docs:cli`. Do not edit by hand.",
    "",
    "## CLI Binaries",
    "",
    "| Binary | Package | Purpose |",
    "|--------|---------|---------|",
    ...allCommands.map(
      (cmd) =>
        `| \`${cmd.name}\` | \`${cmd.name === "nebutra-mcp" ? "@nebutra/mcp" : cmd.name}\` | ${escapePipes(cmd.description)} |`,
    ),
    "",
  ];

  for (const rootCmd of allCommands) {
    sections.push(`## \`${rootCmd.name}\``, "", rootCmd.description, "");

    if (rootCmd.usage) {
      sections.push("```bash", rootCmd.usage, "```", "");
    }

    if (rootCmd.options && rootCmd.options.length > 0) {
      sections.push(
        "### Global Options",
        "",
        "| Flag | Description |",
        "|------|-------------|",
        ...rootCmd.options.map(
          (opt) => `| \`${escapePipes(opt.flags)}\` | ${escapePipes(opt.description)} |`,
        ),
        "",
      );
    }

    if (rootCmd.examples && rootCmd.examples.length > 0) {
      sections.push("### Quick Examples", "", "```bash");
      for (const ex of rootCmd.examples) {
        sections.push(`# ${ex.description}`, ex.command);
      }
      sections.push("```", "");
    }

    if (rootCmd.subcommands && rootCmd.subcommands.length > 0) {
      sections.push("### Subcommands", "");
      for (const sub of rootCmd.subcommands) {
        sections.push(renderCommandSection(sub, rootCmd.name, 4));
      }
    }
  }

  const exitEntries = Object.entries(ExitCode).filter(
    ([, val]) => typeof val === "number",
  ) as Array<[string, ExitCode]>;

  sections.push(
    "## Exit Codes",
    "",
    "| Code | Constant | Meaning |",
    "|------|----------|---------|",
    ...exitEntries.map(
      ([name, code]) =>
        `| \`${code}\` | \`${name}\` | ${escapePipes(EXIT_CODE_DESCRIPTIONS[code] ?? name)} |`,
    ),
    "",
  );

  return `${sections.join("\n").trimEnd()}\n`;
}

async function main(): Promise<void> {
  const options = parseArgs();
  const content = generateDocumentation();

  if (options.stdout) {
    process.stdout.write(content);
    return;
  }

  const fullPath = path.isAbsolute(options.output)
    ? options.output
    : path.resolve(projectRoot, options.output);

  if (options.check) {
    if (!fs.existsSync(fullPath)) {
      console.error(`Missing generated CLI docs at ${options.output}. Run: pnpm docs:cli`);
      process.exit(1);
    }
    const current = fs.readFileSync(fullPath, "utf8");
    if (current !== content) {
      console.error(`Stale generated CLI docs at ${options.output}. Run: pnpm docs:cli`);
      process.exit(1);
    }
    return;
  }

  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, "utf8");
}

main().catch((error: unknown) => {
  console.error("Error generating CLI docs:", error instanceof Error ? error.message : error);
  process.exit(1);
});
