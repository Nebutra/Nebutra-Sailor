/**
 * The plugin's main thread: the only code that touches the Figma document.
 *
 * The window sends a parsed export file; this side validates it again, reads
 * what the file holds, plans, and either reports the plan ("plan") or runs it
 * ("apply"). Each message reads a fresh snapshot, so an import always starts
 * from what the file holds at that moment.
 */

import type { VariablesApi } from "./core/api";
import { type ApplyResult, apply } from "./core/apply";
import { parseDocument } from "./core/doc";
import { plan } from "./core/plan";
import { readSnapshot } from "./core/snapshot";
import type { MainMessage, UiMessage } from "./protocol";

// Type-checks that the real API has everything the core relies on.
const api: VariablesApi = figma.variables;

figma.showUI(__html__, { width: 380, height: 620, themeColors: true });

function post(message: MainMessage): void {
  figma.ui.postMessage(message);
}

function notice(result: ApplyResult, language: string): string {
  if (!result.ok) return result.aborted;
  const { created, updated, skipped } = result.report;
  const failed = result.failed.length ? `, ${result.failed.length} failed` : "";
  return `${language}: ${created.length} created, ${updated.length} updated, ${skipped.length} skipped${failed}.`;
}

async function hello(): Promise<void> {
  const { snapshot } = await readSnapshot(api);
  const ours =
    snapshot.collections.find((entry) => entry.key === "theme") ??
    snapshot.collections.find((entry) => entry.key === "base");
  post({ type: "hello", language: ours?.language ?? null });
}

figma.ui.onmessage = async (message: UiMessage) => {
  try {
    const parsed = parseDocument(message.document);
    if (!parsed.ok) {
      post({ type: "error", message: parsed.error });
      return;
    }
    const { snapshot, handles } = await readSnapshot(api);
    const planned = plan(parsed.document, snapshot);
    if (message.type === "plan") {
      post({ type: "planned", report: planned.report, writes: planned.ops.length });
      return;
    }
    const result = apply(planned, api, handles);
    if (result.ok && result.writes > 0) figma.commitUndo();
    post({ type: "applied", result });
    figma.notify(notice(result, parsed.document.language.name), { error: !result.ok });
  } catch (error) {
    post({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
};

void hello();
