/**
 * Runs inside the pinned KCQ checkout (via tsx, with the chart's own path aliases) and prints the
 * tool catalog as JSON from the same tool-definition factories used by the host.
 *
 * Usage: tsx --tsconfig <generated tsconfig> extract-agent-tools.ts <kcq source dir>
 */
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

type Schema = Record<string, unknown>;
interface ToolRecord {
  name: string;
  label: string;
  description: string;
  safety: "read-only" | "destructive";
  executionMode?: string;
  parameters: Schema;
  origin: "core" | "runtime" | "opt-in";
}

const root = process.argv[2];
if (!root) throw new Error("Pass the KCQ source directory.");
const load = (file: string) => import(pathToFileURL(resolve(root, file)).href);

const unsupported = () => {
  throw new Error("Documentation only reads a tool definition.");
};
const { createChartToolCatalog, createUnwiredScripts } = await load(
  "packages/core/dist/features/agent/tools/index.js",
);
const catalog = createChartToolCatalog({
  indicators: {},
  drawings: {},
  comparisons: {},
  market: { listSources: () => [] },
  scripts: createUnwiredScripts(),
});
const tools: ToolRecord[] = catalog.map((definition: Record<string, unknown>) => ({
  ...plain(definition),
  origin: "core",
}));

const search = await load("packages/agent-runtime/dist/search/impl/web-search-tool.js");
const ask = await load("packages/agent-runtime/dist/tools/ask-user-tool.js");
const interpreter = await load("packages/agent-runtime/dist/tools/code-interpreter/tool.js");
tools.push(
  { ...plain(search.createWebSearchTool({ search: unsupported })), origin: "runtime" },
  { ...plain(ask.createAskUserTool({ request: unsupported })), origin: "runtime" },
  { ...plain(interpreter.createCodeInterpreterTool({})), origin: "opt-in" },
);

function plain(config: Record<string, unknown>) {
  return {
    name: String(config.name),
    label: String(config.label),
    description: String(config.description),
    safety: (config.effect === "read" ? "read-only" : "destructive") as ToolRecord["safety"],
    ...(config.executionMode ? { executionMode: String(config.executionMode) } : {}),
    parameters: JSON.parse(JSON.stringify(config.parameters)) as Schema,
  };
}

process.stdout.write(`${JSON.stringify(tools)}\n`);
