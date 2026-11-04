/**
 * A palette as a link.
 *
 * Everything that changes the generated colours goes in the query string:
 * the seed, any locked role, the token name and the contrast target. Defaults
 * are left out, so the plain page has a plain URL. A seed is written as a bare
 * hex when a hex holds it exactly (the `?seed=rrggbb` form older links used)
 * and as `oklch()` otherwise — a slider position or a P3 colour would lose
 * precision as hex, and the link has to reproduce the palette, not
 * approximate it. A value that does not parse falls back to the default for
 * that field alone.
 */

import { hexToOklch, normalizeHex, type Oklch, oklchToHex } from "./oklch";
import { parseColor } from "./parse";
import type { ContrastTarget } from "./scale";
import { LOCKABLE_IDS, type LockableRoleId } from "./semantic";

export interface PaletteState {
  seed: Oklch;
  name: string;
  target: ContrastTarget;
  locks: Partial<Record<LockableRoleId, Oklch>>;
}

export const NAME_RE = /^[a-z][a-z0-9-]*$/u;
const DEFAULT_NAME = "brand";

const round = (value: number, digits: number) => String(Number.parseFloat(value.toFixed(digits)));

/** Bare hex when it is exact, `oklch()` with four decimals when it is not. */
export function encodeColor(color: Oklch): string {
  const hex = oklchToHex(color);
  const back = hexToOklch(hex);
  const exact =
    Math.abs(back.l - color.l) < 1e-6 &&
    Math.abs(back.c - color.c) < 1e-6 &&
    (color.c < 1e-4 || Math.abs(back.h - color.h) < 1e-4);
  if (exact) return hex.slice(1);
  return `oklch(${round(color.l, 4)} ${round(color.c, 4)} ${round(color.h, 2)})`;
}

function decodeColor(value: string | null): Oklch | null {
  if (!value) return null;
  const hex = normalizeHex(value);
  if (hex) return hexToOklch(hex);
  return parseColor(value)?.oklch ?? null;
}

export function encodeState(state: PaletteState): string {
  const params = new URLSearchParams();
  params.set("seed", encodeColor(state.seed));
  if (state.name !== DEFAULT_NAME && NAME_RE.test(state.name)) params.set("name", state.name);
  if (state.target !== "wcag") params.set("target", state.target);
  for (const id of LOCKABLE_IDS) {
    const lock = state.locks[id];
    if (lock) params.set(id, encodeColor(lock));
  }
  return params.toString();
}

export function decodeState(search: string, fallback: PaletteState): PaletteState {
  const params = new URLSearchParams(search);
  const name = params.get("name");
  const target = params.get("target");
  const locks: PaletteState["locks"] = {};
  for (const id of LOCKABLE_IDS) {
    const lock = decodeColor(params.get(id));
    if (lock) locks[id] = lock;
  }
  return {
    seed: decodeColor(params.get("seed")) ?? fallback.seed,
    name: name && NAME_RE.test(name) ? name : fallback.name,
    target: target === "apca" || target === "wcag" ? target : fallback.target,
    locks: Object.keys(locks).length > 0 ? locks : fallback.locks,
  };
}
