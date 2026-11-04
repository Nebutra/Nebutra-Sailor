"use client";

import { formatLabel, type StatusDotLabels, useUiLabels } from "@nebutra/ui/config";
import type { Ref } from "react";
import { cn } from "../utils/cn";

/* -------------------------------------------------------------------------- *\
 *  StatusDot — deployment-lifecycle indicator.
 *
 *  Surface scope (per Geist guidance):
 *    Deployment lifecycle ONLY: QUEUED | BUILDING | READY | ERROR | CANCELED
 *    | DELETED. For non-deployment statuses (Workflow runs, Queue messages,
 *    Sandbox runs, Cron jobs) use a Badge with the canonical state
 *    vocabulary — don't repurpose the dot.
 *
 *  Behavior:
 *    - QUEUED + BUILDING animate (pulse); all terminal states stay static.
 *      Don't render an additional Spinner alongside.
 *    - The Best Practices say "don't flash colors through every transitional
 *      state on a polling tick" — that's a caller concern (only re-render
 *      when readyState actually changes upstream).
 *    - Pair with RelativeTimeCard when duration matters; the dot alone does
 *      not convey time.
 *
 *  Color isn't the only signal:
 *    Every state ships with a distinct sentence (the `*Title` labels) and a
 *    single-word name, so colorblind users get the same info. Both come from
 *    the `statusDot` section of the labels contract, so they follow the
 *    ConfigProvider locale.
 *
 *  A11y:
 *    - Default: `aria-label` is the state's sentence with `titlePrefix` as its subject.
 *      Don't override with a generic `aria-label="status"` — that loses the
 *      state name.
 *    - When the dot sits next to text that already names the state, pass
 *      `decorative` so the dot becomes `aria-hidden` and screen readers
 *      don't announce the state twice.
\* -------------------------------------------------------------------------- */

// ---------------------------------------------------------------------------
// State catalog — colour token and label key per Geist state
// ---------------------------------------------------------------------------

export type DeploymentState = "QUEUED" | "BUILDING" | "READY" | "ERROR" | "CANCELED" | "DELETED";

type StateLabelKey = Lowercase<DeploymentState>;

type StateMeta = {
  /** Tailwind background utility for the dot. Uses semantic tokens. */
  dotBg: string;
  /** The state's word in `StatusDotLabels`; its sentence is `${key}Title`. */
  key: StateLabelKey;
};

const STATE_META: Readonly<Record<DeploymentState, StateMeta>> = {
  QUEUED: { dotBg: "bg-muted-foreground", key: "queued" },
  BUILDING: { dotBg: "bg-warning", key: "building" },
  READY: { dotBg: "bg-success", key: "ready" },
  ERROR: { dotBg: "bg-destructive", key: "error" },
  CANCELED: { dotBg: "bg-muted-foreground/60", key: "canceled" },
  DELETED: { dotBg: "bg-muted-foreground/40", key: "deleted" },
};

const ANIMATED_STATES: ReadonlySet<DeploymentState> = new Set(["QUEUED", "BUILDING"]);

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface StatusDotProps {
  /** Deployment lifecycle state. */
  state: DeploymentState;
  /** Render the sentence-cased state name next to the dot. */
  label?: boolean;
  /**
   * Noun phrase identifying the entity, the subject of the state's sentence. In lists pass the
   * entity (e.g. `"vercel-site production"`). Don't end with a verb or punctuation.
   * @default the `statusDot.subject` label ("This deployment")
   */
  titlePrefix?: string;
  /** Any of the state names and sentences, over the ConfigProvider locale's. */
  labels?: Partial<StatusDotLabels>;
  /**
   * Mark the dot decorative when the surrounding text already names the state.
   * The dot becomes `aria-hidden` so screen readers don't announce twice.
   * @default false
   */
  decorative?: boolean;
  /** Classes applied to the inline wrapper containing the dot and optional state label. */
  className?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/**
 * Deployment lifecycle indicator with a state-specific accessible sentence.
 * Queued and building states pulse unless motion is reduced; mark it decorative beside equivalent text.
 */
export const StatusDot = function StatusDot({
  ref,
  state,
  label,
  titlePrefix,
  labels: labelOverrides,
  decorative = false,
  className,
}: StatusDotProps & { ref?: Ref<HTMLSpanElement> | undefined }) {
  const labels = useUiLabels("statusDot", labelOverrides);
  const meta = STATE_META[state];
  const title = formatLabel(labels[`${meta.key}Title`], {
    subject: titlePrefix ?? labels.subject,
  });
  const animated = ANIMATED_STATES.has(state);

  return (
    <span
      ref={ref}
      title={title}
      {...(decorative ? { "aria-hidden": "true" } : { "aria-label": title })}
      className={cn("inline-flex items-center gap-2", className)}
    >
      <span
        className={cn(
          "inline-block h-2.5 w-2.5 rounded-full",
          meta.dotBg,
          animated && "animate-pulse motion-reduce:animate-none",
        )}
      />
      {label && (
        <span className="font-sans text-foreground text-sm leading-4">{labels[meta.key]}</span>
      )}
    </span>
  );
};
