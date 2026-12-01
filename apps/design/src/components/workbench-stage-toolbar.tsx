"use client";

import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { Segmented } from "@/components/segmented";

export type StageThemeMode = "auto" | "light" | "dark";

/**
 * Extracts `:root` and active brand light-mode CSS custom properties from same-origin
 * stylesheets so a `"light"` stage island renders accurately even while the outer
 * document is in `.dark` mode — without mutating `<html>` or flashing the whole page.
 */
export function useLightStageVars(enabled: boolean): React.CSSProperties | undefined {
  const [vars, setVars] = React.useState<React.CSSProperties | undefined>(undefined);

  React.useEffect(() => {
    if (!enabled || typeof document === "undefined") {
      setVars(undefined);
      return;
    }

    const brand = document.documentElement.getAttribute("data-brand");
    const collected: Record<string, string> = { colorScheme: "light" };

    const collectFromRules = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSStyleRule) {
          const sel = rule.selectorText ?? "";
          const isRootLight =
            sel === ":root" ||
            (brand !== null && sel.includes(`[data-brand="${brand}"]`) && !sel.includes(".dark"));
          if (isRootLight) {
            for (let i = 0; i < rule.style.length; i++) {
              const prop = rule.style[i];
              if (prop?.startsWith("--")) {
                collected[prop] = rule.style.getPropertyValue(prop).trim();
              }
            }
          }
        } else if ("cssRules" in rule) {
          try {
            const nested = (rule as CSSGroupingRule).cssRules;
            if (nested) collectFromRules(nested);
          } catch {
            // Skip inaccessible grouping rules.
          }
        }
      }
    };

    for (const sheet of Array.from(document.styleSheets)) {
      try {
        if (sheet.cssRules) collectFromRules(sheet.cssRules);
      } catch {
        // Ignore cross-origin stylesheets if any.
      }
    }

    setVars(collected as React.CSSProperties);
  }, [enabled]);

  return vars;
}

export function WorkbenchStageToolbar({
  stageTheme,
  onStageThemeChange,
}: {
  stageTheme: StageThemeMode;
  onStageThemeChange: (next: StageThemeMode) => void;
}) {
  const { isZh, t } = useDesignLocale();

  const themeLabels = isZh
    ? (["跟随", "浅色", "深色"] as const)
    : (["Auto", "Light", "Dark"] as const);

  const selectedThemeLabel =
    stageTheme === "light"
      ? themeLabels[1]
      : stageTheme === "dark"
        ? themeLabels[2]
        : themeLabels[0];

  function handleThemeLabelChange(label: string) {
    if (label === "Light" || label === "浅色") onStageThemeChange("light");
    else if (label === "Dark" || label === "深色") onStageThemeChange("dark");
    else onStageThemeChange("auto");
  }

  return (
    <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 border-hairline border-b bg-muted/40 px-3 py-1">
      <span className="font-medium text-muted-foreground text-xs">{t("Preview", "预览")}</span>

      <Segmented
        className="bg-background/70"
        label={t("Stage theme", "预览背景")}
        onValueChange={handleThemeLabelChange}
        options={themeLabels}
        value={selectedThemeLabel}
      />
    </div>
  );
}
