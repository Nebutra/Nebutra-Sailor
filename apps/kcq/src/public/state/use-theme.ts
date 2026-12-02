/**
 * Colour mode for the public pages: defaults to TradingView pure-black dark mode (`#000000`) on a
 * cold visit for maximum hero visual drama, while respecting explicit `Light` / `Dark` / `System`
 * choices in the footer control (`public-theme-init.js` applies the same resolution before paint).
 */
import { createGlobalState } from "@vueuse/core";
import { computed, readonly, ref, watch } from "vue";
import { browserStorage } from "../locale";
import {
  applyThemeMode,
  readPublicThemePreference,
  resolveThemeMode,
  storePublicThemePreference,
  type ThemeMode,
  type ThemePreference,
} from "../theme";

export const useTheme = createGlobalState(() => {
  const preference = ref<ThemePreference>("dark");
  const systemDark = ref(true);
  const hydrated = ref(false);
  const mode = computed<ThemeMode>(() => resolveThemeMode(preference.value, systemDark.value));

  watch(mode, (next) => {
    if (hydrated.value) applyThemeMode(document.documentElement, next);
  });

  function hydrate() {
    if (hydrated.value) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", (event) => (systemDark.value = event.matches));
    systemDark.value = media.matches;
    preference.value = readPublicThemePreference(browserStorage());
    hydrated.value = true;
    applyThemeMode(document.documentElement, mode.value);
  }

  function choose(next: ThemePreference) {
    preference.value = next;
    storePublicThemePreference(browserStorage(), next);
  }

  return {
    preference: readonly(preference),
    mode,
    hydrated: readonly(hydrated),
    hydrate,
    choose,
  };
});
