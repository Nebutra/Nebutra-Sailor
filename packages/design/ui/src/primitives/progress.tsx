"use client";

import { Progress as BaseProgress } from "@base-ui/react/progress";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { useDebounceValue } from "usehooks-ts";
import { motion, useReducedMotion } from "../shared/animation/motion";
import { easings, motionDurations } from "../tokens/motion";
import { cn } from "../utils/cn";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

/* -------------------------------------------------------------------------- *\
 *  Progress — determinate (or indeterminate) progress bar.
 *
 *  Use cases (per Geist guidance):
 *    File uploads, multi-step setup, build steps, batch deletions — anywhere
 *    the total is knowable. For ~1–3s indeterminate waits use Spinner; for
 *    inline copy like "Saving" use LoadingDots; for quota/ratio use Gauge.
 *
 *  Geist-vs-legacy props:
 *    - `max` is the real ceiling; the bar computes `value / max %` internally
 *      (Geist convention). Don't pre-divide and pass a percentage.
 *    - `type` is the Geist alias for severity: `success | warning | error |
 *      secondary`. The legacy `variant` prop still works for back-compat.
 *    - `colors={{ 0, 25, 50, 75, 100 }}` picks the threshold-band color for
 *      the bar's current % (highest key ≤ pct). Mirror the same breakpoints
 *      used elsewhere (warning at the same threshold a quota note fires).
 *    - `stops` renders dot markers at the given % values with tooltips —
 *      use for genuine multi-stage work (label the stage next to the bar).
 *
 *  A11y:
 *    Base UI sets `role="progressbar"` + `aria-valuemin/max/now` on Root.
 *    We throttle `aria-valuenow` updates to ~1s so screen readers don't
 *    announce every tick of a fast upload.
\* -------------------------------------------------------------------------- */

// ---------------------------------------------------------------------------
// Variants
// ---------------------------------------------------------------------------

const progressVariants = cva("relative overflow-hidden rounded-full", {
  variants: {
    /**
     * Track and fill treatment, used when no severity `type` is supplied.
     * @default "default"
     */
    variant: {
      default: "bg-primary/20",
      primary: "bg-primary/20",
      secondary: "bg-secondary/20",
      destructive: "bg-destructive/20",
      success: "bg-success/20",
      warning: "bg-warning/20",
      outline: "border border-border bg-transparent",
    },
    /**
     * Track thickness: small, standard or large.
     * @default "default"
     */
    size: {
      sm: "h-1.5",
      default: "h-2.5",
      lg: "h-3",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

const progressIndicatorVariants = cva(
  "h-full w-full flex-1 origin-left rtl:origin-right rounded-full transition-colors duration-flow ease-out motion-reduce:transition-none",
  {
    variants: {
      variant: {
        default: "bg-primary",
        primary: "bg-primary",
        secondary: "bg-foreground",
        destructive: "bg-destructive",
        success: "bg-success",
        warning: "bg-warning",
        outline: "bg-primary",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

// Geist `type` → cva `variant` alias
const GEIST_TYPE_TO_VARIANT = {
  success: "success",
  warning: "warning",
  error: "destructive",
  secondary: "secondary",
} as const;

// ---------------------------------------------------------------------------
// Stops + threshold colors
// ---------------------------------------------------------------------------

export interface ProgressStop {
  /** Marker position as a percentage, clamped to 0-100 regardless of the progress maximum. */
  value: number;
  /** Optional content shown in a tooltip when interacting with the marker. */
  tooltip?: React.ReactNode;
  /** Screen-reader text for this marker; markers without it are hidden from assistive technology. */
  ariaLabel?: string;
}

export type ProgressColorMap = Record<number, string>;

function pickThresholdColor(colors: ProgressColorMap, pct: number): string | undefined {
  // Highest key ≤ pct wins. Keys are sorted ascending so we can iterate.
  const keys = Object.keys(colors)
    .map((k) => Number(k))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
  let pick: string | undefined;
  for (const k of keys) {
    if (k <= pct) pick = colors[k];
    else break;
  }
  return pick;
}

// ---------------------------------------------------------------------------
// Throttled aria-valuenow
// ---------------------------------------------------------------------------

/**
 * Throttle a value to ~1Hz so assistive tech is not spammed with
 * `aria-valuenow` updates on fast-moving progress bars.
 *
 * Implemented via `usehooks-ts` `useDebounceValue` with `maxWait === delay`,
 * which is the lodash-canonical way to express a throttle: it emits on the
 * leading edge and is guaranteed to flush a trailing value within `ms`.
 */
function useThrottled<T>(value: T, ms = 1000): T {
  const [throttled] = useDebounceValue(value, ms, {
    leading: true,
    trailing: true,
    maxWait: ms,
  });
  return throttled;
}

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export type ProgressProps = Omit<
  React.ComponentPropsWithoutRef<typeof BaseProgress.Root>,
  "value" | "max"
> &
  VariantProps<typeof progressVariants> & {
    /**
     * Current amount in `max` units; pass null for indeterminate mode. Omitted values start at zero.
     * @default 0
     */
    value?: number | null;
    /**
     * Real positive ceiling used to calculate the completion percentage.
     * @default 100
     */
    max?: number;
    /** Severity treatment that overrides `variant`; error uses the destructive palette. */
    type?: "success" | "warning" | "error" | "secondary";
    /** CSS fill colors keyed by percentage thresholds; the highest threshold at or below progress wins. */
    colors?: ProgressColorMap;
    /** Genuine multi-stage stop markers (dots at given % + Tooltip). */
    stops?: ProgressStop[];
    /** Show a numeric `xx%` label below the bar. */
    showValue?: boolean;
    /**
     * Animate fill changes; false makes fill updates immediate but does not disable the value label's animation.
     * @default true
     */
    animated?: boolean;
    /** Visible caption above the bar; supply `aria-label` or `aria-labelledby` to name the progressbar. */
    label?: string;
  };

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/**
 * Progress bar with a real-value maximum, percentage color thresholds and optional stage markers.
 * Pass null for indeterminate mode and provide an accessible name on the underlying progressbar.
 */
const Progress = function Progress({
  className,
  value = 0,
  max = 100,
  variant,
  type,
  colors,
  stops,
  size,
  showValue = false,
  animated = true,
  label,
  ref,
  ...props
}: ProgressProps & { ref?: React.Ref<React.ElementRef<typeof BaseProgress.Root>> | undefined }) {
  const isIndeterminate = value === undefined || value === null;
  const rawPct = isIndeterminate ? 0 : ((value as number) / max) * 100;
  const pct = Math.min(Math.max(rawPct, 0), 100);
  const throttledPct = useThrottled(pct);
  const shouldReduceMotion = useReducedMotion();
  const shouldAnimate = animated && !shouldReduceMotion && !isIndeterminate;

  // Geist `type` wins over legacy `variant` if both passed.
  const resolvedVariant: VariantProps<typeof progressVariants>["variant"] = type
    ? GEIST_TYPE_TO_VARIANT[type]
    : (variant ?? "default");

  const thresholdColor = colors ? pickThresholdColor(colors, pct) : undefined;
  const targetScaleX = isIndeterminate ? 1 : pct / 100;

  return (
    <div className="w-full space-y-2">
      {label && <div className="text-start font-medium text-foreground text-sm">{label}</div>}
      <div className="relative">
        <BaseProgress.Root
          {...props}
          ref={ref}
          value={isIndeterminate ? null : (value as number)}
          max={max}
          // Throttled aria-valuenow — Base UI reads from valueProp; we
          // override the DOM attr on the same node so AT updates ~1Hz.
          aria-valuenow={isIndeterminate ? undefined : Math.round(throttledPct)}
          className={cn(progressVariants({ variant: resolvedVariant, size }), className)}
        >
          <BaseProgress.Indicator
            data-progress-fill=""
            className={cn(
              progressIndicatorVariants({
                variant: resolvedVariant === "outline" ? "default" : resolvedVariant,
              }),
              isIndeterminate && "animate-pulse",
            )}
            style={thresholdColor ? { backgroundColor: thresholdColor } : undefined}
            render={
              shouldAnimate ? (
                <motion.div
                  initial={false}
                  animate={{ scaleX: targetScaleX }}
                  transition={{
                    duration: motionDurations.reveal / 1000,
                    ease: easings.easeOut,
                  }}
                />
              ) : (
                <motion.div initial={false} style={{ scaleX: targetScaleX }} />
              )
            }
          />
        </BaseProgress.Root>

        {/* Stops — dot markers at given % values, each with an optional tooltip */}
        {stops && stops.length > 0 && (
          <TooltipProvider delayDuration={150}>
            <div className="pointer-events-none absolute inset-0">
              {stops.map((stop) => {
                const stopPct = Math.min(Math.max(stop.value, 0), 100);
                const reached = pct >= stopPct;
                return (
                  <Tooltip key={`${stopPct}-${stop.ariaLabel ?? "marker"}`}>
                    <TooltipTrigger asChild>
                      <span
                        aria-hidden={!stop.ariaLabel ? "true" : undefined}
                        className={cn(
                          "pointer-events-auto -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2 absolute top-1/2 inline-block h-1.5 w-1.5 rounded-full border border-background transition-colors duration-micro ease-out motion-reduce:transition-none",
                          reached ? "bg-foreground" : "bg-muted-foreground/60",
                        )}
                        style={{ insetInlineStart: `${stopPct}%` }}
                      >
                        {stop.ariaLabel && <span className="sr-only">{stop.ariaLabel}</span>}
                      </span>
                    </TooltipTrigger>
                    {stop.tooltip && (
                      <TooltipContent side="top" className="text-xs">
                        {stop.tooltip}
                      </TooltipContent>
                    )}
                  </Tooltip>
                );
              })}
            </div>
          </TooltipProvider>
        )}
      </div>

      {showValue && !isIndeterminate && (
        <div className="text-end font-semibold text-muted-foreground text-xs tabular-nums">
          {Math.round(pct)}%
        </div>
      )}
    </div>
  );
};

export { Progress, progressIndicatorVariants, progressVariants };
