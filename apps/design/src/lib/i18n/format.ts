import { createElement, Fragment, type ReactNode } from "react";

/**
 * Messages are plain strings with `{name}` slots, the ICU-style shape
 * @nebutra/ui's labels already use. A sentence that carries a number or a
 * link is one message, not fragments glued around it, so a translation can
 * put the number or the link wherever its grammar needs it.
 */

const SLOT = /\{(\w+)\}/g;

/** A message with its slots filled by text. An unknown slot stays visible. */
export function fill(message: string, values: Record<string, string | number>): string {
  return message.replace(SLOT, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

/** The slot names a message uses, sorted; a test compares them across languages. */
export function placeholders(message: string): string[] {
  return [...new Set([...message.matchAll(SLOT)].map((match) => match[1] ?? ""))].sort();
}

/** A message with its slots filled by elements: inline code, a link, a key. */
export function rich(message: string, slots: Record<string, ReactNode>): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of message.matchAll(SLOT)) {
    const name = match[1] ?? "";
    if (!(name in slots)) continue;
    const at = match.index ?? 0;
    if (at > last) parts.push(message.slice(last, at));
    parts.push(slots[name]);
    last = at + match[0].length;
  }
  if (last < message.length) parts.push(message.slice(last));
  // Passed as arguments, not an array, so React needs no keys for the runs.
  return createElement(Fragment, null, ...parts);
}
