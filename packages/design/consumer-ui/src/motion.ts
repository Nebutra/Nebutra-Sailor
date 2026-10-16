/**
 * Consumer motion language: three springs and one rule. Products compose these
 * instead of inventing per-component physics, so every surface feels like one app.
 */
export const spring = {
  /** Taps, toggles, small state changes. */
  snappy: { type: "spring", stiffness: 420, damping: 30, mass: 0.8 },
  /** Cards entering, flipping, growing. */
  card: { type: "spring", stiffness: 220, damping: 22 },
  /** Sheets and full-screen transitions. */
  sheet: { type: "spring", stiffness: 300, damping: 34 },
} as const;

export const duration = { fast: 0.16, base: 0.28, slow: 0.48 } as const;

/** True when the user asked the OS to reduce motion; components must then settle instantly. */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
