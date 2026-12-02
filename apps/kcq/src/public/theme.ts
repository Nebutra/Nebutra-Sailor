/**
 * Public-page colour mode. `system` follows `prefers-color-scheme`; an explicit light or dark choice
 * persists and wins. The blocking theme-init script (scripts/landing-plugin.mjs) applies the same
 * resolution before first paint, so hydration never flips the page.
 *
 * One mode per page, one way to follow it:
 * - Only <html> carries `data-theme`; no section or frame pins its own (theme.test.ts).
 * - Markup and CSS follow it through the `--kcq-*` roles; an asset drawn per mode is a
 *   `data-theme-variant` pair (public.css), so prerendered HTML is right before hydration.
 * - Canvases and engines read `useTheme().mode` and redraw from the tokens when it changes.
 */
export const THEME_STORAGE_KEY = "kcq:theme";
export const THEME_PREFERENCES = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type ThemeMode = "light" | "dark";

type ThemeStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readThemePreference(storage: Pick<Storage, "getItem"> | undefined): ThemePreference {
  try {
    const value = storage?.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

/** Public marketing pages default to pure-black dark mode until the visitor explicitly picks a mode. */
export function readPublicThemePreference(
  storage: Pick<Storage, "getItem"> | undefined,
): ThemePreference {
  try {
    const value = storage?.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" || value === "system" ? value : "dark";
  } catch {
    return "dark";
  }
}

export function storePublicThemePreference(
  storage: ThemeStorage | undefined,
  preference: ThemePreference,
) {
  try {
    storage?.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Blocked storage: the choice still applies to this page view.
  }
}

export function storeThemePreference(storage: ThemeStorage | undefined, preference: ThemePreference) {
  try {
    if (preference === "system") storage?.removeItem(THEME_STORAGE_KEY);
    else storage?.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Blocked storage: the choice still applies to this page view.
  }
}

export function resolveThemeMode(preference: ThemePreference, systemDark: boolean): ThemeMode {
  if (preference === "system") return systemDark ? "dark" : "light";
  return preference;
}

/**
 * Swap `data-theme` with every transition suspended for one style recalculation, so the page
 * changes at once instead of cross-fading each element (Paco Coursey; craft-principles rule 41).
 */
export function applyThemeMode(root: HTMLElement, mode: ThemeMode) {
  if (root.getAttribute("data-theme") === mode) return;
  const pause = root.ownerDocument.createElement("style");
  pause.textContent = "*,*::before,*::after{transition:none!important}";
  root.ownerDocument.head.appendChild(pause);
  root.setAttribute("data-theme", mode);
  root.ownerDocument.defaultView?.getComputedStyle(root).opacity;
  pause.remove();
}
