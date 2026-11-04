import { cn } from "@nebutra/ui/utils";
import type { CSSProperties } from "react";
import type { Step } from "@/lib/color/scale";

/**
 * How a generated step is painted: the sRGB hex everywhere, and the Display P3
 * value on screens that can show it, but only for steps where P3 actually holds
 * more chroma. Both go through custom properties so the fill can transition
 * between palettes instead of snapping.
 */
export function swatchStyle(step: Pick<Step, "hex" | "p3" | "wide">): CSSProperties {
  return {
    "--swatch": step.hex,
    "--swatch-p3": step.wide ? step.p3 : step.hex,
  } as CSSProperties;
}

export const SWATCH_FILL =
  "bg-[var(--swatch)] [@media(color-gamut:p3)]:bg-[var(--swatch-p3)] transition-colors duration-flow ease-out motion-reduce:transition-none";

/** A compact read-only strip of a ladder, 1 → 12 along the reading direction. */
export function SwatchStrip({
  steps,
  label,
  className,
}: {
  steps: readonly Step[];
  label: string;
  className?: string;
}) {
  return (
    <div
      aria-label={label}
      className={cn(
        "grid h-8 grid-cols-12 overflow-hidden rounded-md border border-border",
        className,
      )}
      role="img"
    >
      {steps.map((step) => (
        <span
          className={cn("block h-full", SWATCH_FILL)}
          key={step.step}
          style={swatchStyle(step)}
        />
      ))}
    </div>
  );
}
