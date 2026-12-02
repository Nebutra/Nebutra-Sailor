import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import * as p from "@clack/prompts";
import type { Command } from "commander";
import pc from "picocolors";
import { ExitCode } from "../utils/exit-codes";
import { nebultraCommand } from "./metadata";

const SUBCOMMANDS = nebultraCommand.subcommands ?? [];
const KNOWN_COMMANDS = SUBCOMMANDS.map((command) => command.name);

export const COMMAND_DESCRIPTIONS: Record<string, string> = {
  init: "Initialize a Nebutra project and create nebutra.config.json",
  mcp: "Start the Nebutra MCP server for AI agents and editors",
  completions: "Generate shell completions",
  doctor: "Check your Nebutra project setup",
  schema: "Show command schema and argument documentation",
  brand: "Manage governed brand tokens and palettes",
  i18n: "Manage localization files and multilingual product copy",
  infra: "Manage local infrastructure services",
  env: "Validate and manage environment variables",
  license: "Record a support/billing license key locally",
  db: "Database migration and management",
  generate: "Scaffold apps, modules, and code",
  dev: "Start development server",
  build: "Run build workflows",
  lint: "Run lint workflows",
  typecheck: "Run TypeScript checks",
  test: "Run unit and E2E tests",
  e2e: "Run browser E2E suites",
  theme: "Theme registry and governance metadata",
  apply: "Put a Sailor Studio preset on this project",
  studio: "Sailor Studio for agents: preset schema, review link, pull",
  admin: "Platform staff administration: list, grant, revoke",
  ui: "Search, inspect, validate, and migrate @nebutra/ui components",
  ai: "AI provider and gateway routing configuration",
  services: "Microservice management",
  secrets: "Encrypted secrets management",
  login: "Authorize this machine with your Nebutra account (device flow)",
  logout: "Clear local session state",
  whoami: "Show the authorized Nebutra identity",
  upgrade: "Upgrade local CLI tooling",
  link: "Link local project metadata",
  unlink: "Unlink local project metadata",
  status: "Show capability readiness (live/local-fallback/missing-key)",
  sync: "Sync .env.example/.env.local with declared capabilities",
};

function describeCommand(commandName: string): string {
  const explicit = COMMAND_DESCRIPTIONS[commandName];
  if (explicit) return explicit;
  const fallback = SUBCOMMANDS.find((cmd) => cmd.name === commandName)?.description;
  return fallback ?? `Run ${commandName} command`;
}

const KNOWN_FLAGS = [
  "--help",
  "--version",
  "--stdio",
  "--format",
  "--yes",
  "--no-interactive",
  "--no-color",
  "--verbose",
  "--quiet",
  "--dry-run",
  "--if-not-exists",
  "--json",
  "--no-browser",
  "--poll",
  "--preset",
  "--only",
  "--no-build",
];

const fishSubcommands = KNOWN_COMMANDS.map(
  (command) =>
    `complete -c nebutra -n "__fish_use_subcommand_only" -f -a "${command}" -d "${describeCommand(command)}"`,
).join("\n");

/**
 * Generate bash completion script.
 * Provides completion for top-level commands, subcommands, and flags.
 */
function generateBashCompletion(): string {
  return `#!/usr/bin/env bash

_nebutra_completions() {
  local cur prev opts cmd
  COMPREPLY=()
  cur="\${COMP_WORDS[COMP_CWORD]}"
  prev="\${COMP_WORDS[COMP_CWORD-1]}"
  cmd="\${COMP_WORDS[1]}"

  # Subcommands
  local subcommands="${KNOWN_COMMANDS.join(" ")}"

  # Flags
  local flags="${KNOWN_FLAGS.join(" ")}"

  if [[ "\${cmd}" == "apply" && ( \${cur} == -* || "\${prev}" == "apply" ) ]]; then
    COMPREPLY=( $(compgen -W "--preset --only --no-build --format --help" -- \${cur}) )
  elif [[ \${cur} == -* ]]; then
    # Complete flags
    COMPREPLY=( $(compgen -W "\${flags}" -- \${cur}) )
  elif [[ \${COMP_CWORD} -eq 1 ]]; then
    # Complete subcommands at position 1
    COMPREPLY=( $(compgen -W "\${subcommands}" -- \${cur}) )
  elif [[ "\${prev}" == "completions" ]]; then
    COMPREPLY=( $(compgen -W "bash zsh fish install" -- \${cur}) )
  elif [[ "\${prev}" == "theme" ]]; then
    COMPREPLY=( $(compgen -W "list inspect apply" -- \${cur}) )
  elif [[ "\${prev}" == "studio" ]]; then
    COMPREPLY=( $(compgen -W "schema preview list pull" -- \${cur}) )
  elif [[ "\${prev}" == "ui" ]]; then
    COMPREPLY=( $(compgen -W "search component validate migrate" -- \${cur}) )
  elif [[ "\${prev}" == "brand" ]]; then
    COMPREPLY=( $(compgen -W "init apply palette sync verify" -- \${cur}) )
  elif [[ "\${prev}" == "generate" || "\${prev}" == "gen" ]]; then
    COMPREPLY=( $(compgen -W "app package route component" -- \${cur}) )
  elif [[ "\${prev}" == "admin" ]]; then
    COMPREPLY=( $(compgen -W "staff" -- \${cur}) )
  fi

  return 0
}

complete -o bashdefault -o default -o nospace -F _nebutra_completions nebutra
`;
}

/**
 * Generate zsh completion script.
 * Provides command, subcommand, and flag completion for zsh.
 */
function generateZshCompletion(): string {
  return `#compdef nebutra

_nebutra() {
  local -a commands=(
    ${KNOWN_COMMANDS.map((command) => `"${command}:${describeCommand(command)}"`).join("\n    ")}
  )

  local -a global_flags=(
    "--help[Show help message]"
    "--version[Show version]"
  )

  local -a status_flags=(
    "--json[Emit machine-readable JSON]"
  )

  local -a doctor_flags=(
    "--json[Emit machine-readable JSON]"
  )

  local -a sync_flags=(
    "--dry-run[Preview planned additions without writing files]"
    "--json[Emit machine-readable JSON]"
  )

  local -a apply_flags=(
    "--preset[Preset code from Sailor Studio, or a design language id]"
    "--only[Change only one group of knobs: theme | fonts]"
    "--no-build[Write the preset without rebuilding the tokens]"
  )

  local -a mcp_flags=(
    "--stdio[Use stdio transport (default)]"
  )

  local -a schema_flags=(
    "--all[Show full schema for all commands]"
    "--list[List all available command names]"
    "--exit-codes[Show exit codes reference]"
  )

  if (( CURRENT == 2 )); then
    # Complete subcommand
    _describe "command" commands
  else
    case "\${words[2]}" in
      completions)
        _values "shell type" bash zsh fish install
        ;;
      theme)
        if (( CURRENT == 3 )); then
          _values "theme subcommand" list inspect apply
        else
          _arguments "*:options:($global_flags)"
        fi
        ;;
      studio)
        if (( CURRENT == 3 )); then
          _values "studio subcommand" schema preview list pull
        else
          _arguments "*:options:($global_flags)"
        fi
        ;;
      ui)
        if (( CURRENT == 3 )); then
          _values "ui subcommand" search component validate migrate
        else
          _arguments "*:options:($global_flags)"
        fi
        ;;
      brand)
        if (( CURRENT == 3 )); then
          _values "brand subcommand" init apply palette sync verify
        else
          _arguments "*:options:($global_flags)"
        fi
        ;;
      generate|gen)
        if (( CURRENT == 3 )); then
          _values "generate subcommand" app package route component
        else
          _arguments "*:options:($global_flags)"
        fi
        ;;
      admin)
        if (( CURRENT == 3 )); then
          _values "admin subcommand" staff
        else
          _arguments "*:options:($global_flags)"
        fi
        ;;
      apply)
        _arguments "*:options:($global_flags $apply_flags)"
        ;;
      mcp)
        _arguments "*:options:($global_flags $mcp_flags)"
        ;;
      schema)
        _arguments "*:options:($global_flags $schema_flags)"
        ;;
      status)
        _arguments "*:options:($global_flags $status_flags)"
        ;;
      doctor)
        _arguments "*:options:($global_flags $doctor_flags)"
        ;;
      sync)
        _arguments "*:options:($global_flags $sync_flags)"
        ;;
      *)
        _arguments "*:options:($global_flags)"
        ;;
    esac
  fi
}

_nebutra
`;
}

/**
 * Generate fish completion script.
 * Provides command, subcommand, and flag completion for fish shell.
 */
function generateFishCompletion(): string {
  return `# Fish shell completions for nebutra

complete -c nebutra -f -n "__fish_seen_subcommand_from; and not __fish_seen_subcommand_from ${KNOWN_COMMANDS.join(" ")}" -d "Nebutra governance CLI"

# Subcommands
${fishSubcommands}

# Flags
complete -c nebutra -f -a "--help" -d "Show help message"
complete -c nebutra -f -a "--version" -d "Show version"

# theme subcommands
complete -c nebutra -n "__fish_seen_subcommand_from theme" -f -a "list" -d "List design languages"
complete -c nebutra -n "__fish_seen_subcommand_from theme" -f -a "inspect" -d "Inspect a design language"
complete -c nebutra -n "__fish_seen_subcommand_from theme" -f -a "apply" -d "Apply a design language"

# studio subcommands
complete -c nebutra -n "__fish_seen_subcommand_from studio" -f -a "schema" -d "Print preset JSON Schema"
complete -c nebutra -n "__fish_seen_subcommand_from studio" -f -a "preview" -d "Validate and preview a preset"
complete -c nebutra -n "__fish_seen_subcommand_from studio" -f -a "list" -d "List saved Studio presets"
complete -c nebutra -n "__fish_seen_subcommand_from studio" -f -a "pull" -d "Pull a preset onto this project"

# ui subcommands
complete -c nebutra -n "__fish_seen_subcommand_from ui" -f -a "search" -d "Search @nebutra/ui component contracts"
complete -c nebutra -n "__fish_seen_subcommand_from ui" -f -a "component" -d "Inspect a component contract"
complete -c nebutra -n "__fish_seen_subcommand_from ui" -f -a "validate" -d "Validate component production evidence"
complete -c nebutra -n "__fish_seen_subcommand_from ui" -f -a "migrate" -d "Show migration hints for a component"

# brand subcommands
complete -c nebutra -n "__fish_seen_subcommand_from brand" -f -a "init" -d "Initialize brand configuration"
complete -c nebutra -n "__fish_seen_subcommand_from brand" -f -a "apply" -d "Apply brand configuration"
complete -c nebutra -n "__fish_seen_subcommand_from brand" -f -a "palette" -d "Generate brand color palette"
complete -c nebutra -n "__fish_seen_subcommand_from brand" -f -a "sync" -d "Synchronize brand tokens"
complete -c nebutra -n "__fish_seen_subcommand_from brand" -f -a "verify" -d "Verify brand token consistency"

# generate subcommands
complete -c nebutra -n "__fish_seen_subcommand_from generate" -f -a "app" -d "Scaffold a Next.js app"
complete -c nebutra -n "__fish_seen_subcommand_from generate" -f -a "package" -d "Scaffold a categorized package"
complete -c nebutra -n "__fish_seen_subcommand_from generate" -f -a "route" -d "Scaffold a Hono API route"
complete -c nebutra -n "__fish_seen_subcommand_from generate" -f -a "component" -d "Scaffold a UI component"

# admin subcommands
complete -c nebutra -n "__fish_seen_subcommand_from admin" -f -a "staff" -d "Manage platform staff grants"

# apply command flags
complete -c nebutra -n "__fish_seen_subcommand_from apply" -f -a "--preset" -d "Preset code or design language id"
complete -c nebutra -n "__fish_seen_subcommand_from apply" -f -a "--only" -d "Change only one group of knobs: theme | fonts"
complete -c nebutra -n "__fish_seen_subcommand_from apply" -f -a "--no-build" -d "Write preset without rebuilding tokens"

# status and doctor command flags
complete -c nebutra -n "__fish_seen_subcommand_from status" -f -a "--json" -d "Emit machine-readable JSON"
complete -c nebutra -n "__fish_seen_subcommand_from doctor" -f -a "--json" -d "Emit machine-readable JSON"

# sync command flags
complete -c nebutra -n "__fish_seen_subcommand_from sync" -f -a "--dry-run" -d "Preview planned additions without writing files"
complete -c nebutra -n "__fish_seen_subcommand_from sync" -f -a "--json" -d "Emit machine-readable JSON"

# mcp command flags
complete -c nebutra -n "__fish_seen_subcommand_from mcp" -f -a "--stdio" -d "Use stdio transport (default)"

# completions command options
complete -c nebutra -n "__fish_seen_subcommand_from completions" -f -a "bash" -d "Generate bash completions"
complete -c nebutra -n "__fish_seen_subcommand_from completions" -f -a "zsh" -d "Generate zsh completions"
complete -c nebutra -n "__fish_seen_subcommand_from completions" -f -a "fish" -d "Generate fish completions"
complete -c nebutra -n "__fish_seen_subcommand_from completions" -f -a "install" -d "Auto-install completions to shell config"

# schema command flags
complete -c nebutra -n "__fish_seen_subcommand_from schema" -f -a "--all" -d "Show full schema for all commands"
complete -c nebutra -n "__fish_seen_subcommand_from schema" -f -a "--list" -d "List all available command names"
complete -c nebutra -n "__fish_seen_subcommand_from schema" -f -a "--exit-codes" -d "Show exit codes reference"
`;
}

/**
 * Print completion script to stdout.
 */
function printCompletion(shell: string): void {
  const completionMap: Record<string, () => string> = {
    bash: generateBashCompletion,
    zsh: generateZshCompletion,
    fish: generateFishCompletion,
  };

  const generator = completionMap[shell.toLowerCase()];
  if (!generator) {
    console.error(pc.red(`Error: Unknown shell '${shell}'. Supported: bash, zsh, fish`));
    process.exit(ExitCode.INVALID_ARGS);
  }

  console.log(generator());
}

/**
 * Auto-detect the user's shell and install completions.
 */
async function installCompletions(): Promise<void> {
  const shell = process.env.SHELL || "/bin/bash";
  const shellName = shell.split("/").pop() || "bash";

  p.intro(pc.bgCyan(pc.black(" nebutra completions install ")));

  const spinner = p.spinner();
  spinner.start(pc.cyan(`Detecting shell: ${shellName}...`));

  try {
    let configFile: string | null = null;
    let completionDir: string | null = null;
    let installCommand: string | null = null;

    if (shellName === "bash") {
      configFile = join(homedir(), ".bashrc");
      completionDir = join(homedir(), ".bash_completion.d");
      installCommand = "source ~/.bash_completion.d/nebutra";
    } else if (shellName === "zsh") {
      configFile = join(homedir(), ".zshrc");
      completionDir = join(homedir(), ".zsh/completions");
      installCommand = "fpath=(~/.zsh/completions $fpath)";
    } else if (shellName === "fish") {
      completionDir = join(homedir(), ".config/fish/completions");
      installCommand = "# Completions installed to ~/.config/fish/completions/nebutra.fish";
    } else {
      spinner.stop();
      p.log.warn(
        pc.yellow(
          `Warning: Unsupported shell '${shellName}'. Please install completions manually.`,
        ),
      );
      printCompletion("bash");
      p.outro(
        pc.cyan(
          "Run 'nebutra completions bash' (or zsh/fish) to generate completions for your shell.",
        ),
      );
      process.exit(ExitCode.SUCCESS);
    }

    // Ensure completion directory exists
    if (completionDir) {
      const fs = await import("node:fs");
      fs.mkdirSync(completionDir, { recursive: true });

      // Write completion file
      const completionFile = join(completionDir, shellName === "fish" ? "nebutra.fish" : "nebutra");
      const completion =
        shellName === "bash"
          ? generateBashCompletion()
          : shellName === "zsh"
            ? generateZshCompletion()
            : generateFishCompletion();

      writeFileSync(completionFile, completion);
      spinner.stop(pc.green(`Completion script installed to ${completionFile}`));
    }

    // Add sourcing to shell config if needed (except fish)
    if (configFile && installCommand && shellName !== "fish") {
      if (!existsSync(configFile) || !readFileSync(configFile, "utf8").includes("nebutra")) {
        const sourceCommand =
          shellName === "bash"
            ? "\n# nebutra completions\n[[ -f ~/.bash_completion.d/nebutra ]] && source ~/.bash_completion.d/nebutra"
            : "\n# nebutra completions\nfpath=(~/.zsh/completions $fpath)\nautoload -Uz compinit && compinit";

        appendFileSync(configFile, sourceCommand + "\n");
        p.log.info(pc.green(`Added nebutra completions to ${configFile}`));
      }
    }

    p.log.info(pc.cyan("Completions installed! Restart your shell or run:"));
    p.log.info(pc.dim(`  source "${shellName === "bash" ? "~/.bashrc" : "~/.zshrc"}"`));

    p.outro(pc.green("Installation complete!"));
  } catch (error: unknown) {
    spinner.stop();
    p.log.error(pc.red("Error installing completions. You can manually add them by running:"));
    p.log.info(pc.cyan(`  nebutra completions ${shellName} >> ~/.${shellName}rc`));

    if (error instanceof Error) {
      console.error(pc.dim(error.message));
    }

    process.exit(ExitCode.ERROR);
  }
}

export function registerCompletionsCommand(program: Command) {
  program
    .command("completions [shell]")
    .description("Generate or install shell completions")
    .action(async (shell: string | undefined) => {
      if (!shell || shell === "install") {
        await installCompletions();
      } else {
        printCompletion(shell);
      }
    });
}
