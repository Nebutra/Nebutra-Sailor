/** Messages between the plugin window (ui.ts) and the main thread (code.ts). */

import type { ApplyResult } from "./core/apply";
import type { ImportReport } from "./core/plan";

/** The document travels as parsed JSON; the main thread validates it again. */
export type UiMessage = { type: "plan"; document: unknown } | { type: "apply"; document: unknown };

export type MainMessage =
  /** On open: the design language this file's Nebutra collections hold, if any. */
  | { type: "hello"; language: string | null }
  | { type: "planned"; report: ImportReport; writes: number }
  | { type: "applied"; result: ApplyResult }
  | { type: "error"; message: string };
