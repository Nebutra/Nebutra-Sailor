"use client";

import { Check } from "@nebutra/icons";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import type { CatalogEntry } from "../app/(foundations)/icons/_lib/icon-catalog";
import { moveFocus, rangeBetween, toggleIn } from "../app/(foundations)/icons/_lib/icon-grid-keys";
import { iconRecord } from "../app/(foundations)/icons/_lib/icon-registry";

/**
 * The IconBox grid: every result as an option in one multi-select listbox.
 *
 * Built so that a control moving never re-renders it. Size, stroke and colour
 * are custom properties and classes the gallery sets on an element around the
 * grid, and the glyphs inherit them, so a slider drag is one style change the
 * browser applies to every glyph at once while React leaves the grid alone.
 * Cells are memoised and take no handlers: clicks, keys and focus are read
 * once, on the list, from the `data-name` of the cell they hit. Offscreen
 * cells skip style, layout and paint (`content-visibility: auto`).
 *
 * Keyboard: a roving tab stop, arrows by row and column (mirrored in RTL),
 * Home/End, PageUp/PageDown, Enter to open, Space or Cmd/Ctrl-click to select,
 * Shift to extend, Cmd/Ctrl+A for all, Cmd/Ctrl+C for the import line, Escape
 * to close the panel and then to clear the selection.
 */

export type OpenVia = "keyboard" | "pointer";

export interface IconGridProps {
  results: readonly CatalogEntry[];
  selection: ReadonlySet<string>;
  /** The icon open in the detail panel. */
  open: string | null;
  /** The dotted pixel grid behind each glyph; its pitch comes from `--ib-pitch` above. */
  grid: boolean;
  label: string;
  describedBy?: string;
  cellId: (name: string) => string;
  onOpen: (name: string, via: OpenVia) => void;
  onClose: () => void;
  onSelectionChange: (next: ReadonlySet<string>) => void;
  onCopyImport: (names: readonly string[]) => void;
}

const KEYS_THAT_MOVE = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

function nameAt(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>("[data-name]")?.dataset.name ?? null;
}

export const IconGrid = React.memo(function IconGrid({
  results,
  selection,
  open,
  grid,
  label,
  describedBy,
  cellId,
  onOpen,
  onClose,
  onSelectionChange,
  onCopyImport,
}: IconGridProps) {
  const listRef = React.useRef<HTMLDivElement>(null);
  const anchor = React.useRef<string | null>(null);
  const [focused, setFocused] = React.useState<string | null>(null);

  const names = React.useMemo(() => results.map((entry) => entry.name), [results]);
  const indexOf = React.useMemo(() => new Map(names.map((name, i) => [name, i])), [names]);
  const tabbable = focused !== null && indexOf.has(focused) ? focused : (names[0] ?? null);

  const focusCell = (name: string) => {
    document.getElementById(cellId(name))?.focus();
    setFocused(name);
  };

  const extendTo = (name: string) => {
    const next = new Set(selection);
    for (const each of rangeBetween(names, anchor.current, name)) next.add(each);
    onSelectionChange(next);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const name = nameAt(event.target);
    if (!name) return;
    const mod = event.metaKey || event.ctrlKey;
    const key = event.key;

    if (key === "Enter") {
      event.preventDefault();
      onOpen(name, "keyboard");
      return;
    }
    if (key === " ") {
      event.preventDefault();
      if (event.shiftKey) extendTo(name);
      else onSelectionChange(toggleIn(selection, name));
      anchor.current = name;
      return;
    }
    if (key === "Escape") {
      if (open) {
        event.preventDefault();
        onClose();
      } else if (selection.size > 0) {
        event.preventDefault();
        onSelectionChange(new Set());
      }
      return;
    }
    if (mod && key.toLowerCase() === "a") {
      event.preventDefault();
      onSelectionChange(new Set(names));
      return;
    }
    if (mod && key.toLowerCase() === "c") {
      event.preventDefault();
      onCopyImport(selection.size > 0 ? [...selection] : [name]);
      return;
    }
    if (!KEYS_THAT_MOVE.has(key) || !listRef.current) return;

    const computed = getComputedStyle(listRef.current);
    const next = moveFocus(
      indexOf.get(name) ?? -1,
      { key, ctrl: mod },
      {
        count: names.length,
        columns: computed.gridTemplateColumns.split(" ").filter(Boolean).length,
        rtl: computed.direction === "rtl",
      },
    );
    const target = next === null ? undefined : names[next];
    if (!target) return;
    event.preventDefault();
    focusCell(target);
    if (event.shiftKey) extendTo(target);
    else anchor.current = target;
  };

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const name = nameAt(event.target);
    if (!name) return;
    if (event.metaKey || event.ctrlKey) {
      onSelectionChange(toggleIn(selection, name));
      anchor.current = name;
      return;
    }
    if (event.shiftKey) {
      extendTo(name);
      return;
    }
    anchor.current = name;
    onOpen(name, "pointer");
  };

  const handleFocus = (event: React.FocusEvent<HTMLDivElement>) => {
    const name = nameAt(event.target);
    if (name && name !== focused) setFocused(name);
  };

  return (
    // The list is a pixel wider and taller than its frame, so the last column's
    // and last row's hairlines sit under the frame's own border: one line at
    // every seam, and a short last row ends on the card colour.
    <div className="overflow-hidden rounded-panel border border-border bg-card">
      <div
        aria-describedby={describedBy}
        aria-label={label}
        aria-multiselectable="true"
        className="group/ib -me-px -mb-px grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]"
        data-grid={grid ? "on" : "off"}
        onClick={handleClick}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
        ref={listRef}
        role="listbox"
      >
        {results.map((entry) => (
          <IconCell
            id={cellId(entry.name)}
            key={entry.name}
            name={entry.name}
            open={open === entry.name}
            selected={selection.has(entry.name)}
            tabbable={tabbable === entry.name}
          />
        ))}
      </div>
    </div>
  );
});

/** Camel-case words with a break opportunity between them, so a long name wraps at a word. */
function Words({ name }: { name: string }) {
  const words = name.split(/(?<=[a-z0-9])(?=[A-Z])/u);
  return words.map((word, index) => (
    <React.Fragment key={`${index}-${word}`}>
      {index > 0 ? <wbr /> : null}
      {word}
    </React.Fragment>
  ));
}

/**
 * The frame around a glyph. It is one grid pitch larger than the glyph on each
 * side and paints the dots in its content box, half a pitch in, so a dot lands
 * on every grid intersection of the glyph's 16-unit box, edges included.
 */
export const GLYPH_FRAME =
  "flex size-[var(--ib-frame)] shrink-0 items-center justify-center bg-clip-content bg-origin-content p-[var(--ib-pad)] group-data-[grid=on]/ib:bg-[length:var(--ib-pitch)_var(--ib-pitch)] group-data-[grid=on]/ib:bg-[radial-gradient(circle,var(--ib-dot)_0.75px,transparent_1.25px)]";

const IconCell = React.memo(function IconCell({
  id,
  name,
  tabbable,
  selected,
  open,
}: {
  id: string;
  name: string;
  tabbable: boolean;
  selected: boolean;
  open: boolean;
}) {
  const record = iconRecord(name);
  if (!record) return null;
  const { Icon } = record;
  return (
    <div
      aria-selected={selected}
      className={cn(
        "group/cell grid cursor-default select-none scroll-my-24 border-border border-e border-b",
        "[contain-intrinsic-size:auto_8rem] [content-visibility:auto]",
        "transition-[background-color,box-shadow] duration-[var(--motion-duration-micro)] ease-[var(--ease-out)] motion-reduce:transition-none",
        // The system ring, drawn inside the cell: outside it would be covered by
        // the next cell and clipped by the frame and by paint containment.
        "focus-visible:-outline-offset-2!",
        selected ? "bg-accent" : "hover:bg-accent/50",
        open && "inset-ring-1 inset-ring-foreground/30",
      )}
      data-name={name}
      id={id}
      role="option"
      tabIndex={tabbable ? 0 : -1}
    >
      <span className="flex flex-col items-center gap-2 px-2 pt-4 pb-3 [grid-area:1/1]">
        <span className={GLYPH_FRAME} data-stroke={record.strokeEditable ? "edit" : undefined}>
          <Icon className="size-[var(--ib-size)] shrink-0" />
        </span>
        <span className="line-clamp-2 w-full break-words text-center font-medium text-2xs text-muted-foreground leading-snug transition-[color] duration-[var(--motion-duration-micro)] ease-[var(--ease-out)] group-hover/cell:text-foreground group-aria-selected/cell:text-foreground motion-reduce:transition-none">
          <Words name={name} />
        </span>
      </span>
      {selected ? (
        <span
          aria-hidden="true"
          className="m-1.5 grid size-4 place-items-center self-start justify-self-end rounded-full bg-foreground text-background [grid-area:1/1]"
        >
          <Check size={10} />
        </span>
      ) : null}
    </div>
  );
});
