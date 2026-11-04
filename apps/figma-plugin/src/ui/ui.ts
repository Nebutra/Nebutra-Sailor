/**
 * The plugin window: pick a source, a language and modes; see what the export
 * holds and what an import would do to this file; run it.
 *
 * Plain DOM, no framework: the window is one form. Everything that comes
 * from the network is written with textContent, never as HTML.
 */

import { parseDocument } from "../core/doc";
import type { ImportReport } from "../core/plan";
import { type DocumentSummary, summarize } from "../core/summary";
import type { MainMessage, UiMessage } from "../protocol";
import { type ExportIndex, fetchJson, figmaFileName, type ModeChoice, parseIndex } from "./source";

type SourceId = "production" | "local" | "file";

const ORIGINS: Record<Exclude<SourceId, "file">, string> = {
  production: __DESIGN_ORIGIN__,
  local: __DEV_ORIGIN__,
};

function byId<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`#${id} is missing from ui.html`);
  return node as T;
}

const view = {
  sourceHint: byId<HTMLParagraphElement>("source-hint"),
  pick: byId<HTMLDivElement>("pick"),
  language: byId<HTMLSelectElement>("language"),
  filePick: byId<HTMLDivElement>("file-pick"),
  file: byId<HTMLInputElement>("file"),
  status: byId<HTMLParagraphElement>("status"),
  preview: byId<HTMLElement>("preview"),
  counts: byId<HTMLTableSectionElement>("counts"),
  countsNote: byId<HTMLParagraphElement>("counts-note"),
  skipped: byId<HTMLDetailsElement>("skipped"),
  plan: byId<HTMLElement>("plan"),
  warning: byId<HTMLParagraphElement>("warning"),
  tally: byId<HTMLDListElement>("tally"),
  changes: byId<HTMLDetailsElement>("changes"),
  conflicts: byId<HTMLDetailsElement>("conflicts"),
  notes: byId<HTMLUListElement>("notes"),
  result: byId<HTMLElement>("result"),
  resultText: byId<HTMLParagraphElement>("result-text"),
  failures: byId<HTMLUListElement>("failures"),
  run: byId<HTMLButtonElement>("run"),
};

const state = {
  source: "production" as SourceId,
  index: null as ExportIndex | null,
  language: null as string | null,
  mode: "both" as ModeChoice,
  /** The loaded export, as parsed JSON, and a label for it. */
  json: null as unknown,
  label: "",
  languageName: "",
  /** What this Figma file holds, from the main thread. */
  fileLanguage: null as string | null,
  touched: false,
  report: null as ImportReport | null,
  writes: 0,
  busy: false,
  /** Bumped on every load so a slow response cannot overwrite a newer one. */
  load: 0,
};

function send(message: UiMessage): void {
  parent.postMessage({ pluginMessage: message }, "*");
}

function host(origin: string): string {
  return new URL(origin).host;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function setStatus(text: string, tone: "info" | "error" = "info"): void {
  view.status.textContent = text;
  view.status.dataset.tone = tone;
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

function preview(names: string[], limit = 4): string {
  return names.length <= limit
    ? names.join(", ")
    : `${names.slice(0, limit).join(", ")} and ${names.length - limit} more`;
}

function languageName(id: string): string {
  return state.index?.languages.find((language) => language.id === id)?.name ?? id;
}

// ── Rendering ───────────────────────────────────────────────────────────────

function resetDocument(): void {
  state.json = null;
  state.report = null;
  state.writes = 0;
  view.preview.hidden = true;
  view.plan.hidden = true;
  renderRun();
}

function renderSource(): void {
  const fromFile = state.source === "file";
  view.pick.hidden = fromFile;
  view.filePick.hidden = !fromFile;
  view.sourceHint.textContent = fromFile
    ? "A .figma.json file downloaded from the design site's token export."
    : state.source === "local"
      ? `Reads the design site running on ${host(ORIGINS.local)}.`
      : `Reads ${host(ORIGINS.production)}/tokens/export.`;
}

function renderLanguages(): void {
  view.language.replaceChildren(
    ...(state.index?.languages ?? []).map((language) => {
      const option = el("option", language.name);
      option.value = language.id;
      option.selected = language.id === state.language;
      return option;
    }),
  );
  view.language.disabled = !state.index;
}

function renderSummary(summary: DocumentSummary): void {
  view.counts.replaceChildren(
    ...summary.collections.map((collection) => {
      const row = el("tr");
      row.append(
        el("th", collection.name),
        el("td", collection.modes.join(" / ")),
        el("td", String(collection.byType.COLOR), "num"),
        el("td", String(collection.byType.FLOAT), "num"),
        el("td", String(collection.byType.STRING), "num"),
        el("td", String(collection.total), "num"),
      );
      row.firstElementChild?.setAttribute("scope", "row");
      return row;
    }),
  );
  const aliases = summary.collections.reduce((sum, collection) => sum + collection.aliases, 0);
  const hidden = summary.collections.reduce((sum, collection) => sum + collection.hidden, 0);
  view.countsNote.textContent = `${plural(summary.total, "variable")} from ${summary.language.name}. ${plural(aliases, "alias", "aliases")}; ${hidden} hidden from Figma's pickers (palette steps, durations and plain numbers, still usable as alias targets).`;

  const [summaryLine, list] = [
    view.skipped.querySelector("summary"),
    view.skipped.querySelector("ul"),
  ];
  if (summaryLine)
    summaryLine.textContent = `${plural(summary.skipped.total, "token")} with no Figma variable type`;
  list?.replaceChildren(
    ...summary.skipped.groups.map((group) => {
      const item = el("li");
      item.append(
        el("span", `${group.cssVars.length} · ${group.reason}`),
        el("code", preview(group.cssVars)),
      );
      return item;
    }),
  );
  view.skipped.hidden = summary.skipped.total === 0;
  view.preview.hidden = false;
}

function fillDisclosure(
  details: HTMLDetailsElement,
  heading: string,
  items: [string, string][],
): void {
  details.hidden = items.length === 0;
  const summaryLine = details.querySelector("summary");
  if (summaryLine) summaryLine.textContent = heading;
  details.querySelector("ul")?.replaceChildren(
    ...items.map(([name, detail]) => {
      const item = el("li");
      item.append(el("code", name), el("span", detail));
      return item;
    }),
  );
}

function renderPlan(): void {
  const report = state.report;
  if (!report) return;
  const conflicts = report.skipped.filter((entry) => entry.source === "file");
  const tally: [string, number][] = [
    ["Create", report.created.length],
    ["Update", report.updated.length],
    ["Unchanged", report.unchanged.length],
    ["Skipped", report.skipped.length],
    ["Stale", report.stale.length],
  ];
  view.tally.replaceChildren(
    ...tally.map(([label, count]) => {
      const group = el("div");
      group.append(el("dt", label), el("dd", String(count)));
      return group;
    }),
  );

  const change = report.languageChange;
  view.warning.hidden = !change;
  if (change)
    view.warning.textContent = `This file holds ${languageName(change.from)}. Importing ${report.language.name} changes the values of the same variables in place, so layers bound to them follow.`;

  fillDisclosure(
    view.changes,
    `${plural(report.updated.length, "variable")} to update`,
    report.updated.map((entry) => [entry.name, entry.changes.join(", ")]),
  );
  fillDisclosure(
    view.conflicts,
    `${plural(conflicts.length, "variable")} this file blocks`,
    conflicts.map((entry) => [entry.name, entry.reason]),
  );
  const stale = report.stale.length
    ? [
        `${plural(report.stale.length, "variable")} from an earlier import ${report.stale.length === 1 ? "is" : "are"} not in this export (${preview(
          report.stale.map((entry) => entry.name),
          3,
        )}). The plugin never deletes; remove ${report.stale.length === 1 ? "it" : "them"} in Figma if unused.`,
      ]
    : [];
  view.notes.replaceChildren(...[...report.notes, ...stale].map((note) => el("li", note)));
  view.plan.hidden = false;
  renderRun();
}

function renderRun(): void {
  const report = state.report;
  const button = view.run;
  if (state.busy) {
    button.textContent = "Importing…";
    button.disabled = true;
    return;
  }
  if (!report) {
    button.textContent = "Import";
    button.disabled = true;
    return;
  }
  if (state.writes === 0) {
    button.textContent = "Up to date";
    button.disabled = true;
    return;
  }
  const fresh = report.collections.every((collection) => collection.status === "created");
  const count = report.created.length + report.updated.length;
  button.textContent = fresh
    ? `Import ${plural(count, "variable")}`
    : count > 0
      ? `Update ${plural(count, "variable")}`
      : "Update collections";
  button.disabled = false;
}

// ── Loading ─────────────────────────────────────────────────────────────────

function takeDocument(json: unknown, label: string): void {
  const parsed = parseDocument(json);
  if (!parsed.ok) {
    setStatus(parsed.error, "error");
    return;
  }
  state.json = json;
  state.label = label;
  state.languageName = parsed.document.language.name;
  renderSummary(summarize(parsed.document));
  setStatus(`Comparing ${label} with this file…`);
  send({ type: "plan", document: json });
}

async function loadDocument(): Promise<void> {
  if (state.source === "file" || !state.language) return;
  const load = ++state.load;
  resetDocument();
  const origin = ORIGINS[state.source];
  const file = figmaFileName(state.language, state.mode);
  setStatus(`Loading ${file}…`);
  const result = await fetchJson(origin, file);
  if (load !== state.load) return;
  if (!result.ok) {
    setStatus(result.error, "error");
    return;
  }
  takeDocument(result.json, file);
}

async function loadIndex(): Promise<void> {
  if (state.source === "file") return;
  const load = ++state.load;
  state.index = null;
  resetDocument();
  renderLanguages();
  const origin = ORIGINS[state.source];
  setStatus(`Reading the export list from ${host(origin)}…`);
  const result = await fetchJson(origin, "index.json");
  if (load !== state.load) return;
  if (!result.ok) {
    setStatus(result.error, "error");
    return;
  }
  const index = parseIndex(result.json);
  if (!index || index.languages.length === 0) {
    setStatus(`${host(origin)} lists no Figma Variables files.`, "error");
    return;
  }
  state.index = index;
  const known = (id: string | null) =>
    id && index.languages.some((language) => language.id === id) ? id : null;
  state.language =
    known(state.fileLanguage) ?? known(state.language) ?? index.languages[0]?.id ?? null;
  renderLanguages();
  await loadDocument();
}

// ── Events ──────────────────────────────────────────────────────────────────

for (const input of document.querySelectorAll<HTMLInputElement>('input[name="source"]'))
  input.addEventListener("change", () => {
    state.source = input.value as SourceId;
    state.touched = true;
    state.load += 1;
    renderSource();
    resetDocument();
    setStatus("");
    void loadIndex();
  });

for (const input of document.querySelectorAll<HTMLInputElement>('input[name="mode"]'))
  input.addEventListener("change", () => {
    state.mode = input.value as ModeChoice;
    state.touched = true;
    void loadDocument();
  });

view.language.addEventListener("change", () => {
  state.language = view.language.value;
  state.touched = true;
  void loadDocument();
});

view.file.addEventListener("change", async () => {
  const file = view.file.files?.[0];
  if (!file) return;
  resetDocument();
  try {
    takeDocument(JSON.parse(await file.text()), file.name);
  } catch (error) {
    setStatus(
      `${file.name} is not JSON (${error instanceof Error ? error.message : String(error)}).`,
      "error",
    );
  }
});

view.run.addEventListener("click", () => {
  if (!state.json || state.busy) return;
  state.busy = true;
  renderRun();
  setStatus(`Importing ${state.languageName}…`);
  send({ type: "apply", document: state.json });
});

window.addEventListener("message", (event: MessageEvent<{ pluginMessage?: MainMessage }>) => {
  const message = event.data?.pluginMessage;
  if (!message) return;
  switch (message.type) {
    case "hello":
      state.fileLanguage = message.language;
      // Open on the language this file already holds, unless the user moved on.
      if (
        !state.touched &&
        state.index &&
        message.language &&
        message.language !== state.language
      ) {
        state.language = message.language;
        renderLanguages();
        void loadDocument();
      }
      return;
    case "planned":
      state.report = message.report;
      state.writes = message.writes;
      setStatus(message.writes === 0 ? `This file matches ${state.label}.` : "");
      renderPlan();
      return;
    case "applied": {
      state.busy = false;
      const { result } = message;
      if (!result.ok) {
        setStatus(result.aborted, "error");
        renderRun();
        return;
      }
      const { created, updated, unchanged, skipped } = result.report;
      view.resultText.textContent = `${state.languageName}: ${created.length} created, ${updated.length} updated, ${unchanged.length} unchanged, ${skipped.length} skipped.`;
      view.failures.replaceChildren(
        ...result.failed.map((failure) => {
          const item = el("li");
          item.append(el("code", failure.name), el("span", failure.error));
          return item;
        }),
      );
      view.result.hidden = false;
      if (state.json) send({ type: "plan", document: state.json });
      return;
    }
    case "error":
      state.busy = false;
      setStatus(message.message, "error");
      renderRun();
      return;
  }
});

renderSource();
void loadIndex();
