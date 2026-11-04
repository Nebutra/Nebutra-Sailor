import {
  pages as enPages,
  shell as enShell,
  visuals as enVisuals,
  type PageMessages,
  type ShellMessages,
  type VisualMessages,
} from "./en";
import type { Locale } from "./locale";
import { pages as zhPages, shell as zhShell, visuals as zhVisuals } from "./zh-CN";

/**
 * One accessor per pack, so a module takes only the pack it reads: the
 * header imports `shellMessages` and its bundle carries the shell strings,
 * not the page bodies.
 */

export type { PageMessages, ShellMessages, VisualMessages };

export function shellMessages(locale: Locale): ShellMessages {
  return locale === "zh-CN" ? zhShell : enShell;
}

export function visualMessages(locale: Locale): VisualMessages {
  return locale === "zh-CN" ? zhVisuals : enVisuals;
}

export function pageMessages(locale: Locale): PageMessages {
  return locale === "zh-CN" ? zhPages : enPages;
}
