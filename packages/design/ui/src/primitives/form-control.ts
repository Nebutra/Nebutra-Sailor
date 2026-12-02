/**
 * Shared form-control interaction classes.
 *
 * Contract:
 * - Native outline is always owned by the design system.
 * - Text-like controls draw their tokenized control ring on :focus so mouse
 *   focus cannot leak native square outlines.
 * - Keyboard-only emphasis remains the default pattern for non-text controls.
 * - Invalid state keeps a persistent border, with ring escalation on :focus.
 */

type FormControlSlot = "input" | "textarea" | "select";

export const formControlFocusClassNames = {
  input:
    "outline-none focus:border-ring/70 focus:ring-[length:var(--input-focus-ring-width)] focus:ring-ring/18",
  textarea:
    "outline-none focus:border-ring/70 focus:ring-[length:var(--textarea-focus-ring-width)] focus:ring-ring/18",
  select:
    "outline-none focus:border-ring/70 focus:ring-[length:var(--select-focus-ring-width)] focus:ring-ring/18",
} as const satisfies Record<FormControlSlot, string>;

export const formControlInvalidClassNames = {
  input:
    "aria-invalid:border-destructive/60 aria-invalid:focus:border-destructive aria-invalid:focus:ring-destructive/20",
  textarea:
    "aria-invalid:border-destructive/60 aria-invalid:focus:border-destructive aria-invalid:focus:ring-destructive/20",
  select:
    "aria-invalid:border-destructive/60 aria-invalid:focus:border-destructive aria-invalid:focus:ring-destructive/20",
} as const satisfies Record<FormControlSlot, string>;

/**
 * Keyboard focus for controls drawn by a proxy: checkbox, radio, switch, toggle.
 *
 * Paints the 2026 double-layer optical halo (1px crisp inner ring + 3px diffused
 * translucent outer aura via `--shadow-focus`) on the visible proxy span.
 */
export const controlFocusProxyClassName =
  "peer-focus-visible:outline-1 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-[var(--focus-ring-color,hsl(var(--ring)/0.52))] peer-focus-visible:shadow-[var(--shadow-focus)]";

/**
 * Keyboard focus for a non-text control that is itself the focusable element:
 * button, combobox trigger, option cards, toggle-group items.
 * 1px crisp inner ring + 3px soft outer halo, blooming smoothly on `:focus-visible`.
 */
export const controlFocusVisibleClassName =
  "focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring-color,hsl(var(--ring)/0.52))] focus-visible:shadow-[var(--shadow-focus)]";

/**
 * Keyboard focus for a native range input thumb.
 */
export const rangeThumbFocusClassName = [
  "focus-visible:[&::-webkit-slider-thumb]:outline-1 focus-visible:[&::-webkit-slider-thumb]:outline-offset-1 focus-visible:[&::-webkit-slider-thumb]:outline-[var(--focus-ring-color,hsl(var(--ring)/0.52))] focus-visible:[&::-webkit-slider-thumb]:shadow-[var(--shadow-focus)]",
  "focus-visible:[&::-moz-range-thumb]:outline-1 focus-visible:[&::-moz-range-thumb]:outline-offset-1 focus-visible:[&::-moz-range-thumb]:outline-[var(--focus-ring-color,hsl(var(--ring)/0.52))] focus-visible:[&::-moz-range-thumb]:shadow-[var(--shadow-focus)]",
].join(" ");
