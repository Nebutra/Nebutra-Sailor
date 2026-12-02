"use client";

import { getBuiltInBrandPackage } from "@nebutra/theme";
import { tokenValue } from "@nebutra/tokens/values";
import { cn } from "@nebutra/ui/utils";

export type Mode = "light" | "dark";

function factoryPalette(mode: Mode): [string, string, string] {
  const v = (name: Parameters<typeof tokenValue>[0]) => tokenValue(name, mode);
  return [`hsl(${v("--background")})`, `hsl(${v("--foreground")})`, `hsl(${v("--primary")})`];
}

function packagePalette(id: string, mode: Mode): [string, string, string] | null {
  const pkg = getBuiltInBrandPackage(id);
  if (!pkg) return null;
  const s = pkg.modes?.[mode]?.semantic ?? pkg.semantic;
  return [`hsl(${s.background})`, `hsl(${s.foreground})`, `hsl(${s.primary})`];
}

function paletteFor(id: string, mode: Mode): [string, string, string] | null {
  return id === "factory" ? factoryPalette(mode) : packagePalette(id, mode);
}

/**
 * A language's canvas, ink and action fill as three spaced dots — the glyph
 * every place on the site uses for "this language", so the header switcher,
 * its menu and the language strip all name a language the same way.
 */
export function PaletteDots({
  id,
  mode,
  className,
}: {
  id: string;
  mode: Mode;
  className?: string;
}) {
  const palette = paletteFor(id, mode);
  if (!palette) return null;
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center gap-1", className)}>
      {palette.map((colour, index) => (
        <span
          className="size-2.5 rounded-full ring-1 ring-border ring-inset"
          key={index}
          style={{ background: colour }}
        />
      ))}
    </span>
  );
}
