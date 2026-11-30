/** Read the same scoped settings and public theme resolver as the chart. */
import { resolveTheme, themeToCssVars } from "@363045841yyt/klinechart-core";
import { normalizeSettings, readActiveLayoutSettings } from "@363045841yyt/klinechart-core/config";
import { readThemePreference } from "./public/theme";

export function initialChartThemeSetting(
  storage: Pick<Storage, "getItem"> | undefined = typeof window !== "undefined"
    ? window.localStorage
    : undefined,
): "light" | "dark" | "auto" {
  const preference = readThemePreference(storage);
  return preference === "system" ? "auto" : preference;
}

export async function initializeProfileTheme() {
  const saved = await readActiveLayoutSettings();
  const settings = normalizeSettings(saved ?? { theme: initialChartThemeSetting() });
  const mode =
    settings.theme === "dark" ||
    (settings.theme === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches)
      ? "dark"
      : "light";
  const theme = resolveTheme(mode, settings.isAsiaMarket, settings.colorPresetSettings);
  for (const [name, value] of Object.entries(themeToCssVars(theme))) {
    document.body.style.setProperty(name, value);
  }
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
  document.documentElement.classList.toggle("dark", mode === "dark");
}
