/**
 * Whether a value already in Figma equals the one in the file.
 *
 * Figma stores numbers and colour channels as 32-bit floats and the export
 * rounds to six decimals, so equality has a tolerance: colour channels within
 * 1e-4 (far below one 8-bit step, 1/255), numbers within a relative 1e-5.
 * Text compares exactly. An alias is equal when it points at the same Figma
 * variable.
 */

import { type DocLiteral, type DocType, isAlias } from "./doc";

const CHANNEL = 1e-4;
const RELATIVE = 1e-5;

function close(a: number, b: number, tolerance: number): boolean {
  return Math.abs(a - b) <= tolerance;
}

export function sameLiteral(current: unknown, desired: DocLiteral, type: DocType): boolean {
  if (current === undefined || isAlias(current)) return false;
  if (type === "STRING") return current === desired;
  if (type === "FLOAT")
    return (
      typeof current === "number" &&
      typeof desired === "number" &&
      close(current, desired, RELATIVE * Math.max(1, Math.abs(desired)))
    );
  if (typeof current !== "object" || current === null || typeof desired !== "object") return false;
  const have = current as { r?: unknown; g?: unknown; b?: unknown; a?: unknown };
  const want = desired as { r: number; g: number; b: number; a?: number };
  const channels: [unknown, number][] = [
    [have.r, want.r],
    [have.g, want.g],
    [have.b, want.b],
    [have.a ?? 1, want.a ?? 1],
  ];
  return channels.every(([a, b]) => typeof a === "number" && close(a, b, CHANNEL));
}

export function sameAlias(current: unknown, targetFigmaId: string | undefined): boolean {
  return targetFigmaId !== undefined && isAlias(current) && current.id === targetFigmaId;
}

export function sameScopes(current: readonly string[], desired: readonly string[]): boolean {
  const have = new Set(current);
  const want = new Set(desired);
  return have.size === want.size && [...want].every((scope) => have.has(scope));
}
