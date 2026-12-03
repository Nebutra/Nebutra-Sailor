/**
 * Display helpers for Sailor Studio's resolved token readout.
 *
 * Applying a theme lives in `@/lib/preset-carrier` — the Brand Package carrier
 * the app itself uses. Keeping this module free of `@nebutra/design-tokens/themes`
 * avoids pulling static DTCG theme JSON into Studio's initial client bundle.
 */

export type ThemeMode = "light" | "dark";

export type TokenRow = { name: string; value: string };

/**
 * Wrap an HSL channel triple the way every consumer does (`hsl(var(--x))`).
 * Complete colors (hex/oklch/rgb/hsl) pass through untouched.
 */
export function channelsToCss(channels: string | undefined, fallback: string): string {
  const v = channels?.trim();
  if (!v) return fallback;
  if (v.startsWith("#") || v.startsWith("hsl") || v.startsWith("oklch") || v.startsWith("rgb")) {
    return v;
  }
  return `hsl(${v})`;
}
