"use client";

import { Check, Link } from "@nebutra/icons";
import { Button } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { gamutOf } from "@/lib/color/gamut";
import { formatOklch, type Oklch, oklchToHex } from "@/lib/color/oklch";
import type { SemanticPalette } from "@/lib/color/semantic";
import { useCopy } from "@/lib/use-copy";
import { BAND, Chip } from "../app/(tokens)/tokens/_components/primitives";
import { SWATCH_FILL, SwatchStrip, swatchStyle } from "./palette-swatches";

/**
 * The palette's summary, pinned under the site header while the page scrolls:
 * what the seed is, what the six roles came out as, and the link that
 * reproduces all of it.
 */
export function PaletteBar({
  seed,
  palette,
  query,
}: {
  seed: Oklch;
  palette: SemanticPalette;
  /** The encoded state, so the link is current even before the address bar catches up. */
  query: string;
}) {
  const { copied, copy } = useCopy();
  const hex = oklchToHex(seed);
  const gamut = gamutOf(seed);
  const brand = palette.roles.find((role) => role.id === "brand");

  const copyLink = () => {
    const url = new URL(window.location.href);
    url.search = query;
    url.hash = "";
    void copy(url.toString(), "link");
  };

  return (
    <div
      className={cn(
        BAND,
        "sticky top-28 z-[var(--layer-raised)] flex flex-wrap items-center gap-x-4 gap-y-2 border-border border-y bg-background/85 py-2.5 backdrop-blur-md lg:top-16",
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="size-6 shrink-0 rounded-md ring-1 ring-border ring-inset transition-colors duration-flow ease-out motion-reduce:transition-none"
          // Generated colour: the seed.
          style={{ backgroundColor: hex }}
        />
        <span className="flex min-w-0 flex-col">
          <span className="font-medium font-mono text-foreground text-xs">
            <bdi>{hex}</bdi>
          </span>
          <span className="hidden truncate font-mono text-2xs text-muted-foreground sm:block">
            <bdi>{formatOklch(seed)}</bdi>
          </span>
        </span>
        {gamut === "srgb" ? null : <Chip tone="warn">{gamut === "p3" ? "P3" : "beyond P3"}</Chip>}
      </div>

      {brand ? (
        <SwatchStrip
          className="hidden h-6 min-w-0 max-w-sm flex-1 md:grid"
          label="Brand ladder, light, steps 1 to 12"
          steps={brand.light}
        />
      ) : null}

      <ul
        aria-label="Role solids, step 9"
        className="m-0 hidden list-none items-center gap-1 p-0 sm:flex"
      >
        {palette.roles.map((role) => {
          const solid = role.light[8];
          return solid ? (
            <li className="flex" key={role.id}>
              <span
                aria-label={`${role.label} ${solid.hex}`}
                className={cn("size-4 rounded-full ring-1 ring-border ring-inset", SWATCH_FILL)}
                role="img"
                style={swatchStyle(solid)}
              />
            </li>
          ) : null;
        })}
      </ul>

      <Button className="ms-auto" onClick={copyLink} size="sm" variant="outline">
        {copied === "link" ? <Check size={14} /> : <Link size={14} />}
        {copied === "link" ? "Link copied" : "Copy link"}
      </Button>
    </div>
  );
}
