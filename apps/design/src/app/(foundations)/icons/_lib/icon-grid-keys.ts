/**
 * Where focus goes in the icon grid, and how a selection grows.
 *
 * The grid is one list laid out in rows by CSS, so a key press is index
 * arithmetic once the column count is known (read from the rendered grid, not
 * assumed). Kept free of the DOM so the edges are tested: short last rows, the
 * mirrored arrows of a right-to-left page, a focus index that fell out of the
 * list when the results changed.
 */

export interface GridShape {
  count: number;
  columns: number;
  /** Right-to-left: the start of a row is on the right, so the horizontal arrows swap. */
  rtl: boolean;
}

export interface GridKey {
  key: string;
  /** Ctrl or Cmd held: Home and End go to the ends of the grid instead of the row. */
  ctrl: boolean;
}

const PAGE_ROWS = 3;

/** The index focus moves to, or null when the key is not a grid key. */
export function moveFocus(index: number, input: GridKey, shape: GridShape): number | null {
  const { count, rtl } = shape;
  const columns = Math.max(1, shape.columns);
  const handled = [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "Home",
    "End",
    "PageUp",
    "PageDown",
  ].includes(input.key);
  if (!handled || count === 0) return null;
  // No item has focus yet (or the list was empty): the first press lands on the first item.
  if (index < 0) return 0;

  const last = count - 1;
  const at = Math.min(index, last);
  const clamp = (value: number) => Math.min(last, Math.max(0, value));
  const rowStart = at - (at % columns);
  const row = Math.floor(at / columns);
  const lastRow = Math.floor(last / columns);

  switch (input.key) {
    case "ArrowRight":
      return clamp(rtl ? at - 1 : at + 1);
    case "ArrowLeft":
      return clamp(rtl ? at + 1 : at - 1);
    case "ArrowDown":
      if (at + columns <= last) return at + columns;
      // The row below is shorter than this column: land on its last item.
      return row < lastRow ? last : at;
    case "ArrowUp":
      return at - columns >= 0 ? at - columns : at;
    case "Home":
      return input.ctrl ? 0 : rowStart;
    case "End":
      return input.ctrl ? last : Math.min(rowStart + columns - 1, last);
    case "PageDown":
      return clamp(at + PAGE_ROWS * columns);
    case "PageUp":
      return clamp(at - PAGE_ROWS * columns);
    default:
      return null;
  }
}

/** Shift-click: every name from the anchor to the target, inclusive, in list order. */
export function rangeBetween(
  names: readonly string[],
  anchor: string | null,
  target: string,
): string[] {
  const from = anchor === null ? -1 : names.indexOf(anchor);
  const to = names.indexOf(target);
  if (from === -1 || to === -1) return [target];
  return names.slice(Math.min(from, to), Math.max(from, to) + 1);
}

/** A copy of the set with the name added, or removed if it was there. */
export function toggleIn(set: ReadonlySet<string>, name: string): Set<string> {
  const next = new Set(set);
  if (next.has(name)) next.delete(name);
  else next.add(name);
  return next;
}
