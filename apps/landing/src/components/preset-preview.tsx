"use client";

import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Moon,
  RotateCounterClockwise,
  Sun,
} from "@nebutra/icons";
import { getBuiltInBrandPackage } from "@nebutra/theme/client";
import { useTheme } from "@nebutra/tokens";
import { isDualModeBrand } from "@nebutra/tokens/brand-package";
import {
  factoryBrandPackage,
  PRESET_BASES,
  type Preset,
  type PresetBase,
  parsePreset,
} from "@nebutra/tokens/preset";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { env } from "@/lib/env";
import { PRESET_COOKIE, readPresetCookie, writePresetCookie } from "@/lib/preset-cookie";

/**
 * Interactive design-language preview bar for builds with
 * NEXT_PUBLIC_PRESET_PREVIEW=1 (the demonstration site linked from Studio).
 *
 * Reads and writes the shared preset cookie, reloads /preset-preview.css live
 * without leaving the page, and syncs color mode cleanly for single-mode vs
 * dual-mode design languages. A project's own site never enables this flag.
 */

interface BaseOption {
  id: PresetBase;
  name: string;
  dualMode: boolean;
  darkDefault: boolean;
  swatch: string;
}

function getBasePackage(base: PresetBase) {
  return base === "factory" ? factoryBrandPackage() : getBuiltInBrandPackage(base);
}

const BASE_OPTIONS: BaseOption[] = PRESET_BASES.map((id) => {
  const pkg = getBasePackage(id);
  const swatch =
    pkg?.roles?.action ?? pkg?.modes?.light?.roles?.action ?? pkg?.modes?.dark?.roles?.action;
  return {
    id,
    name: id === "factory" ? "Factory" : (pkg?.name ?? id),
    dualMode: pkg ? isDualModeBrand(pkg) : true,
    darkDefault: Boolean(pkg?.darkDefault),
    swatch: swatch ? `hsl(${swatch})` : "hsl(var(--primary))",
  };
});

/** Re-request the server-painted stylesheet after the cookie changes. */
function refreshStylesheet() {
  const link = document.querySelector<HTMLLinkElement>('link[href^="/preset-preview.css"]');
  if (link) link.href = `/preset-preview.css?v=${Date.now()}`;
}

function resolveBaseFromCode(code: string | null): {
  base: PresetBase;
  isCustom: boolean;
  preset: Preset | null;
} {
  if (!code) return { base: "factory", isCustom: false, preset: null };
  try {
    const preset = parsePreset(code);
    const isCustom = Object.keys(preset).length > 1;
    return { base: preset.base, isCustom, preset };
  } catch {
    return { base: "factory", isCustom: false, preset: null };
  }
}

export function PresetPreview() {
  const t = useTranslations("site.presetPreview");
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [code, setCode] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("preset");
    if (fromUrl) {
      try {
        const preset = parsePreset(fromUrl);
        writePresetCookie(fromUrl);
        refreshStylesheet();
        if (preset.mode === "light" || preset.mode === "dark") {
          setTheme(preset.mode);
        } else {
          const pkg = getBasePackage(preset.base);
          if (pkg && !isDualModeBrand(pkg)) {
            setTheme(pkg.darkDefault ? "dark" : "light");
          }
        }
      } catch {
        // Not a preset: leave the site as it is.
      }
    }
    setCode(readPresetCookie(document.cookie));
    setMounted(true);
  }, [setTheme]);

  const { base: activeBase, isCustom } = useMemo(() => resolveBaseFromCode(code), [code]);
  const activeOption = useMemo(
    () => BASE_OPTIONS.find((item) => item.id === activeBase) ?? BASE_OPTIONS[0],
    [activeBase],
  );

  const selectBase = useCallback(
    (nextBase: PresetBase) => {
      const nextCode = nextBase === "factory" ? null : nextBase;
      writePresetCookie(nextCode);
      refreshStylesheet();
      const url = new URL(window.location.href);
      if (url.searchParams.has("preset")) {
        url.searchParams.delete("preset");
        window.history.replaceState(null, "", url);
      }
      setCode(nextCode);

      const option = BASE_OPTIONS.find((item) => item.id === nextBase);
      if (option) {
        if (!option.dualMode) {
          setTheme(option.darkDefault ? "dark" : "light");
        } else {
          setTheme(option.darkDefault ? "dark" : "light");
        }
      }
    },
    [setTheme],
  );

  const resetToDefault = useCallback(() => {
    selectBase("factory");
  }, [selectBase]);

  const toggleMode = useCallback(() => {
    if (!activeOption?.dualMode) return;
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }, [activeOption, resolvedTheme, setTheme]);

  const studioHref = useMemo(() => {
    const demoBase = env.NEXT_PUBLIC_DEMO_CTA_URL;
    if (!demoBase) return null;
    try {
      const url = new URL(`${demoBase.replace(/\/+$/, "")}/studio`);
      if (code) url.searchParams.set("preset", code);
      return url.toString();
    } catch {
      return null;
    }
  }, [code]);

  if (!mounted || !activeOption) return null;

  const isDark = resolvedTheme === "dark";
  const isAppRoute = pathname === "/app" || pathname.startsWith("/app/");

  return (
    <section
      aria-label={t("regionAria")}
      data-cookie={PRESET_COOKIE}
      className={cn(
        "fixed z-[var(--layer-floating)] max-w-[calc(100vw-1.5rem)] items-center gap-1 rounded-full border border-border bg-card/95 p-1 shadow-ambient-md backdrop-blur-xl",
        isAppRoute ? "end-4 bottom-3 hidden lg:flex" : "bottom-4 left-1/2 flex -translate-x-1/2",
      )}
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-2 rounded-full px-3 text-xs font-medium text-foreground"
            aria-label={t("switchLanguageAria")}
          >
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full ring-1 ring-border"
              style={{ backgroundColor: activeOption.swatch }}
            />
            <span className="truncate">{activeOption.name}</span>
            <ChevronDown size={13} aria-hidden="true" className="text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="center" sideOffset={10} className="w-56">
          <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
            {t("menuTitle")}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {BASE_OPTIONS.map((option) => {
            const selected = option.id === activeBase && !isCustom;
            return (
              <DropdownMenuItem
                key={option.id}
                onClick={() => selectBase(option.id)}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="size-2.5 shrink-0 rounded-full ring-1 ring-border"
                    style={{ backgroundColor: option.swatch }}
                  />
                  <span className="truncate">{option.name}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <span>{option.dualMode ? t("dualMode") : t("darkOnly")}</span>
                  <Check
                    size={14}
                    aria-hidden="true"
                    className={selected ? "text-foreground opacity-100" : "opacity-0"}
                  />
                </span>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {activeOption.dualMode ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 rounded-full text-muted-foreground hover:text-foreground"
          aria-label={isDark ? t("switchToLight") : t("switchToDark")}
          onClick={toggleMode}
        >
          {isDark ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
        </Button>
      ) : null}

      {isCustom && code ? (
        <>
          <code className="hidden rounded-full bg-muted px-2 py-0.5 font-mono text-xs text-foreground sm:inline">
            {code}
          </code>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 rounded-full text-muted-foreground hover:text-foreground"
            aria-label={t("resetAria")}
            onClick={resetToDefault}
          >
            <RotateCounterClockwise size={14} aria-hidden="true" />
          </Button>
        </>
      ) : null}

      {studioHref ? (
        <>
          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-8 gap-1 rounded-full px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <a href={studioHref}>
              <span>{t("openStudio")}</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </Button>
        </>
      ) : null}
    </section>
  );
}
