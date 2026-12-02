"use client";

/**
 * Inline Light / Dark / Split control for the component Examples & States tab.
 *
 * `@nebutra/tokens` declares light values on `:root` and dark values on `.dark`.
 * Light and dark sync with the site's `ThemeProvider`, while Split pins the
 * document to `:root` light locally and wraps the right-hand comparison column
 * in `.dark`.
 */

import { Moon, Sun } from "@nebutra/icons";
import { useTheme } from "@nebutra/tokens";
import { ToggleGroup, ToggleGroupItem } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { PortalContainerProvider } from "@nebutra/ui/utils/portal-container";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { useMounted } from "@/lib/use-mounted";

export type PreviewMode = "light" | "dark" | "split";

function useSplitPin(split: boolean, resolved: "light" | "dark") {
  React.useEffect(() => {
    if (!split) return;
    const root = document.documentElement;
    root.classList.remove("dark");
    return () => {
      root.classList.toggle("dark", resolved === "dark");
    };
  }, [split, resolved]);
}

export function PreviewTheme({ children }: { children: React.ReactNode }) {
  const { t } = useDesignLocale();
  const { resolvedTheme, setTheme } = useTheme();
  const [split, setSplit] = React.useState(false);
  const mounted = useMounted();
  const mode: PreviewMode | null = split ? "split" : mounted ? resolvedTheme : null;
  useSplitPin(split, resolvedTheme);

  function setMode(next: PreviewMode) {
    if (next === "split") {
      setSplit(true);
      return;
    }
    setSplit(false);
    setTheme(next);
  }

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-hairline border-b pb-3.5">
        <ToggleGroup
          aria-label={t("Preview theme", "预览主题")}
          className="gap-0.5 rounded-md p-0.5"
          onValueChange={(next: string | string[]) => {
            if (next === "light" || next === "dark" || next === "split") {
              setMode(next);
            }
          }}
          type="single"
          value={mode ?? ""}
        >
          <ToggleGroupItem
            className="h-7 gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-xs active:scale-[0.97] motion-reduce:active:scale-100"
            value="light"
          >
            <Sun aria-hidden className="size-3.5" />
            {t("Light", "浅色")}
          </ToggleGroupItem>
          <ToggleGroupItem
            className="h-7 gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-xs active:scale-[0.97] motion-reduce:active:scale-100"
            value="dark"
          >
            <Moon aria-hidden className="size-3.5" />
            {t("Dark", "深色")}
          </ToggleGroupItem>
          <ToggleGroupItem
            className="h-7 gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-xs active:scale-[0.97] motion-reduce:active:scale-100"
            value="split"
          >
            {t("Split", "双栏对比")}
          </ToggleGroupItem>
        </ToggleGroup>
        <p className="m-0 text-muted-foreground text-xs">
          {mode === "split"
            ? t(
                "Compare light and dark side by side, including menus and dialogs.",
                "左右并排对比浅色与深色表现（含下拉菜单与弹窗浮层）。",
              )
            : t(
                "Preview specimens in light or dark, or choose Split to compare both.",
                "切换浅色或深色预览，或开启“双栏对比”同屏检视双主题。",
              )}
        </p>
      </div>

      {mode === "split" ? (
        <div className="grid gap-4 pt-6 lg:grid-cols-2">
          <Pane dark={false} label={t("Light", "浅色")}>
            {children}
          </Pane>
          <Pane dark label={t("Dark", "深色")}>
            {children}
          </Pane>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

function Pane({
  children,
  dark,
  label,
}: {
  children: React.ReactNode;
  dark: boolean;
  label: string;
}) {
  const [host, setHost] = React.useState<HTMLDivElement | null>(null);

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-muted/50 px-2.5 py-0.5 font-medium text-muted-foreground text-xs">
          {dark ? <Moon aria-hidden className="size-3" /> : <Sun aria-hidden className="size-3" />}
          {label}
        </span>
      </div>
      <PortalContainerProvider container={host}>
        <div
          className={cn(
            "min-w-0 rounded-xl border border-hairline bg-background p-4 text-foreground [&_section]:mx-0 [&_section]:px-0",
            dark && "dark",
          )}
          ref={setHost}
        >
          {children}
        </div>
      </PortalContainerProvider>
    </div>
  );
}
