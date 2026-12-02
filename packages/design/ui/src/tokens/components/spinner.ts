/**
 * Spinner Component Tokens — Layer 3
 *
 * Stepped 12-spoke optical activity indicator: centered spoke geometry
 * (`barLeft = barWidth / 2`, `barTop = barHeight / 2`) with `steps(12, end)`
 * discrete tick progression so spokes never blur into a continuous fan.
 */

import { primitiveRadius, primitiveSizing, primitiveTransition } from "../primitive";

export const spinnerSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: primitiveSizing.xs,
} as const;

export type SpinnerSize = keyof typeof spinnerSizes;

export const spinnerTones = {
  default: "text-muted-foreground",
  foreground: "text-foreground",
  inverse: "text-primary-foreground",
} as const;

export type SpinnerTone = keyof typeof spinnerTones;

export const spinnerTokens = {
  defaultSize: "md",
  barCount: 12,
  barWidth: "24%",
  barHeight: "7.5%",
  barLeft: "12%",
  barTop: "3.75%",
  barTranslate: "145%",
  barRadius: primitiveRadius.full,
  opacity: {
    min: 0.16,
    max: 0.92,
  },
  motion: {
    duration: primitiveTransition.duration.cinematic * 2,
    easing: "steps(12, end)",
  },
} as const;
