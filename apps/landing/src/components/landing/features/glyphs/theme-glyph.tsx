"use client";

import { BlendMode, Check, Droplet } from "@nebutra/icons";
import { Badge } from "@nebutra/ui/primitives";
import type { SubpackageGlyphProps } from "./types";

/**
 * ThemeGlyph — CSS-only 9 design-language switcher preview.
 *
 * Shows the 9 shipped Sailor design languages (`factory`, `cosmos`, `gsap`,
 * `linear`, `notion`, `raycast`, `stripe`, `vanta`, `vercel`) driven by
 * `@nebutra/design-tokens` and `data-design-language` / `html[data-brand]`.
 */

const FOOTER = "data-design-language · @nebutra/design-tokens";

type ThemeCopy = { heading: string };

type DesignLanguageChip = {
  id: string;
  swatch: string;
};

const LANGUAGES: readonly DesignLanguageChip[] = [
  { id: "factory", swatch: "oklch(0.55 0.22 256)" },
  { id: "linear", swatch: "oklch(0.58 0.18 275)" },
  { id: "vercel", swatch: "oklch(0.22 0.01 260)" },
  { id: "stripe", swatch: "oklch(0.56 0.21 270)" },
  { id: "raycast", swatch: "oklch(0.62 0.22 25)" },
  { id: "notion", swatch: "oklch(0.45 0.03 65)" },
  { id: "cosmos", swatch: "oklch(0.32 0.04 280)" },
  { id: "gsap", swatch: "oklch(0.72 0.20 142)" },
  { id: "vanta", swatch: "oklch(0.24 0.02 250)" },
] as const;

const ACTIVE_ID = "factory";

export function ThemeGlyph({ copy }: SubpackageGlyphProps) {
  const t = copy as ThemeCopy;

  return (
    <div aria-hidden className="flex w-full flex-col justify-center" style={{ height: 160 }}>
      <div className="mx-auto flex w-full max-w-[320px] flex-col gap-2 rounded-[var(--radius-lg)] bg-background p-3 shadow-sm ring-1 ring-border">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-foreground">
            <BlendMode className="h-3 w-3" aria-hidden="true" />
            <span>{t.heading}</span>
          </div>
          <Badge
            variant="outline"
            size="sm"
            className="h-4 gap-1 px-1.5 font-mono text-[9px] tabular-nums"
          >
            <Droplet className="h-2 w-2" aria-hidden="true" />9
          </Badge>
        </div>

        {/* 9 design languages 3x3 matrix */}
        <div className="grid grid-cols-3 gap-1">
          {LANGUAGES.map((lang) => {
            const isActive = lang.id === ACTIVE_ID;
            return (
              <div
                key={lang.id}
                className="relative flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-muted/70 px-1.5 py-1"
                style={{
                  boxShadow: isActive
                    ? "0 0 0 1.5px hsl(var(--primary))"
                    : "inset 0 0 0 1px hsl(var(--border))",
                }}
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: lang.swatch }}
                />
                <span className="truncate font-mono text-[8.5px] leading-tight text-foreground">
                  {lang.id}
                </span>
                {isActive ? (
                  <Check className="ml-auto h-2.5 w-2.5 shrink-0 text-primary" aria-hidden="true" />
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="truncate font-mono text-[9px] text-muted-foreground">{FOOTER}</div>
      </div>
    </div>
  );
}
