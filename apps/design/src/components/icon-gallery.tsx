"use client";

import { brand } from "@nebutra/brand/metadata";
import { Button, EmptyState } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { useCopy } from "@/lib/use-copy";
import { searchCatalog } from "../app/(foundations)/icons/_lib/icon-catalog";
import { downloadText } from "../app/(foundations)/icons/_lib/icon-export";
import {
  CATALOG,
  ICON_COUNT,
  iconRecord,
  isIcon,
  STROKE_EDITABLE,
} from "../app/(foundations)/icons/_lib/icon-registry";
import {
  DEFAULT_STATE,
  gridStep,
  type IconBoxState,
  type IconLook,
  iconRequestUrl,
  importLine,
  readState,
  strokeOverride,
  TONES,
  writeState,
} from "../app/(foundations)/icons/_lib/icon-settings";
import { spriteSvg } from "../app/(foundations)/icons/_lib/icon-svg";
import { IconFacets, IconSearch, IconStylePanel, KeyboardHints } from "./icon-controls";
import { IconDetail } from "./icon-detail";
import { IconGrid, type OpenVia } from "./icon-grid";

/**
 * IconBox: the whole @nebutra/icons set as a workbench.
 *
 * State lives here and in the URL (`?q=&size=&stroke=…`), so a configured view
 * is a link. Every visual control reaches the grid as custom properties and
 * classes on an element around it, never as props, so moving a slider
 * restyles the glyphs without re-rendering the grid. Typing is deferred: the input updates
 * at once and the results follow when React has a moment. The children are
 * memoised and get only the slice of state they draw, so a keystroke renders
 * the search field and nothing else until the results are ready.
 */

const cellId = (name: string) => `ib-${name}`;
const HINTS_ID = "ib-keys";
const BYCATALOG = new Map(CATALOG.map((entry) => [entry.name, entry]));

/** Custom properties for the glyphs: size, frame, pixel-grid pitch, and any stroke override. */
function glyphVars(look: IconLook): React.CSSProperties {
  const pitch = (look.size / 16) * gridStep(look.size);
  return {
    ["--ib-size" as string]: `${look.size}px`,
    ["--ib-pitch" as string]: `${pitch}px`,
    ["--ib-pad" as string]: `${pitch / 2}px`,
    ["--ib-frame" as string]: `${look.size + 2 * pitch}px`,
    ["--ib-dot" as string]: "color-mix(in oklab, var(--color-muted-foreground) 55%, transparent)",
    ...(look.stroke === null ? {} : { ["--ib-stroke" as string]: String(look.stroke) }),
    ...(look.cap === null ? {} : { ["--ib-cap" as string]: look.cap }),
    ...(look.join === null ? {} : { ["--ib-join" as string]: look.join }),
  };
}

/**
 * Stroke rules reach only glyphs marked `data-stroke="edit"`, and only for the
 * parts that were changed, so an untouched icon keeps its own values.
 */
function strokeRules(look: IconLook): string {
  return cn(
    look.stroke !== null && "[&_[data-stroke=edit]_*]:[stroke-width:var(--ib-stroke)]",
    look.cap !== null && "[&_[data-stroke=edit]_*]:[stroke-linecap:var(--ib-cap)]",
    look.join !== null && "[&_[data-stroke=edit]_*]:[stroke-linejoin:var(--ib-join)]",
  );
}

function toneClass(tone: IconBoxState["tone"]): string {
  return TONES.find((entry) => entry.id === tone)?.className ?? "text-foreground";
}

export function IconGallery() {
  const [state, setState] = React.useState<IconBoxState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = React.useState(false);
  const [selection, setSelection] = React.useState<ReadonlySet<string>>(() => new Set());
  const focusOnOpen = React.useRef(false);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const { copied, copy } = useCopy();

  const patch = React.useCallback(
    (next: Partial<IconBoxState>) => setState((current) => ({ ...current, ...next })),
    [],
  );

  // Read the URL once, after mount: the server render has no query string.
  React.useEffect(() => {
    setState(readState(window.location.search, isIcon));
    setHydrated(true);
  }, []);

  // Write it back, never before the read, and not on every slider tick.
  React.useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      const url = `${window.location.pathname}${writeState(state)}${window.location.hash}`;
      window.history.replaceState(window.history.state, "", url);
    }, 150);
    return () => clearTimeout(timer);
  }, [hydrated, state]);

  const query = React.useDeferredValue(state.query);
  const { category, drawing, size, stroke, cap, join, tone, grid } = state;
  const facets = React.useMemo(() => ({ category, drawing }), [category, drawing]);
  const look = React.useMemo<IconLook>(
    () => ({ size, stroke, cap, join, tone, grid }),
    [size, stroke, cap, join, tone, grid],
  );
  const search = React.useMemo(() => searchCatalog(CATALOG, query, facets), [query, facets]);
  const strokeTargets = React.useMemo(
    () => search.results.filter((entry) => STROKE_EDITABLE.has(entry.name)).length,
    [search.results],
  );

  const style = React.useMemo(() => glyphVars(look), [look]);
  const strokeClassName = strokeRules(look);
  const gridClassName = cn(toneClass(tone), strokeClassName);

  const handleOpen = React.useCallback(
    (name: string, via: OpenVia) => {
      focusOnOpen.current = via === "keyboard";
      patch({ icon: name });
    },
    [patch],
  );
  const handleClose = React.useCallback(() => patch({ icon: null }), [patch]);
  const handleCopyImport = React.useCallback(
    (names: readonly string[]) => void copy(importLine(names), "import"),
    [copy],
  );
  const downloadSprite = () => {
    const override = strokeOverride(state);
    const symbols = [...selection].flatMap((name) => {
      const record = iconRecord(name);
      const entry = BYCATALOG.get(name);
      if (!record || !entry) return [];
      return [
        { id: entry.slug, tree: record.tree, stroke: record.strokeEditable ? override : null },
      ];
    });
    downloadText(spriteSvg(symbols), "icons.svg");
  };

  const filtered = category !== "all" || drawing !== "all";
  const openRecord = state.icon ? (iconRecord(state.icon) ?? null) : null;
  const openEntry = state.icon ? (BYCATALOG.get(state.icon) ?? null) : null;

  return (
    <div className="flex flex-col gap-5" data-iconbox="">
      <div className="flex flex-col gap-4">
        <IconSearch
          inputRef={searchRef}
          patch={patch}
          query={state.query}
          shown={search.results.length}
          total={ICON_COUNT}
        />
        <IconFacets counts={search} patch={patch} state={facets} />
        <IconStylePanel patch={patch} state={look} strokeTargets={strokeTargets} />
        <KeyboardHints id={HINTS_ID} />
      </div>

      {search.results.length === 0 ? (
        <EmptyState.Root
          description={
            filtered
              ? "Nothing matches in the chosen category and drawing. Clear them, try a synonym, or ask for the icon."
              : "Nothing in the set matches. Try a synonym, or ask for the icon to be drawn."
          }
          title={state.query.trim() ? `No icon for “${state.query.trim()}”` : "No icons here"}
        >
          <Button asChild size="sm" variant="outline">
            <a
              href={iconRequestUrl({ github: brand.social.github, name: brand.name }, state.query)}
              rel="noreferrer"
              target="_blank"
            >
              Request an icon on GitHub
            </a>
          </Button>
          {filtered || state.query ? (
            <Button
              onClick={() => {
                patch({ query: "", category: "all", drawing: "all" });
                searchRef.current?.focus();
              }}
              size="sm"
              variant="ghost"
            >
              Clear search and filters
            </Button>
          ) : null}
        </EmptyState.Root>
      ) : (
        <div className={gridClassName} style={style}>
          <IconGrid
            cellId={cellId}
            describedBy={HINTS_ID}
            grid={grid}
            label="Icons"
            onClose={handleClose}
            onCopyImport={handleCopyImport}
            onOpen={handleOpen}
            onSelectionChange={setSelection}
            open={state.icon}
            results={search.results}
            selection={selection}
          />
        </div>
      )}

      <span aria-live="polite" className="sr-only">
        {copied === "import" ? "Import line copied" : ""}
      </span>

      {selection.size > 0 ? (
        <section
          aria-label="Selected icons"
          className="sticky bottom-4 flex justify-center motion-safe:transition-[opacity,translate] motion-safe:duration-flow motion-safe:ease-out motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0"
        >
          <div className="flex max-w-full flex-wrap items-center gap-1 rounded-panel border border-border bg-popover p-1.5 ps-4 text-popover-foreground text-sm shadow-md">
            <span className="me-2 tabular-nums">{selection.size} selected</span>
            <Button onClick={() => handleCopyImport([...selection])} size="sm" variant="ghost">
              {copied === "import" ? "Copied" : "Copy import"}
            </Button>
            <Button onClick={downloadSprite} size="sm" variant="ghost">
              Download sprite
            </Button>
            <Button onClick={() => setSelection(new Set())} size="sm" variant="ghost">
              Clear
            </Button>
          </div>
        </section>
      ) : null}

      <IconDetail
        cellId={cellId}
        entry={openEntry}
        focusOnOpen={focusOnOpen}
        glyphStyle={style}
        onClose={handleClose}
        patch={patch}
        record={openRecord}
        state={look}
        strokeClassName={strokeClassName}
        toneClass={toneClass(tone)}
      />
    </div>
  );
}
