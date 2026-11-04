"use client";
// @brand-exempt: design-system documentation copy; it names the product in prose and carries no brand colour or domain literal.

import { Button, ColorPickerPopover, Input, Kbd, Slider } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { gamutOf, maxChroma } from "@/lib/color/gamut";
import { type Oklch, oklchToHex } from "@/lib/color/oklch";
import { type ColorFormat, parseColor } from "@/lib/color/parse";
import type { ContrastTarget } from "@/lib/color/scale";
import { Chip } from "../app/(tokens)/tokens/_components/primitives";
import { Segmented } from "./segmented";

/**
 * Starting hues, as OKLCH rather than hex: one lightness, one chroma, the hue
 * walked around the wheel, then gamut-mapped. They are a way in, not a brand.
 */
const HUES = [
  { label: "Red", h: 25 },
  { label: "Orange", h: 55 },
  { label: "Amber", h: 85 },
  { label: "Lime", h: 125 },
  { label: "Green", h: 155 },
  { label: "Teal", h: 185 },
  { label: "Cyan", h: 215 },
  { label: "Blue", h: 255 },
  { label: "Violet", h: 290 },
  { label: "Magenta", h: 335 },
] as const;

const FORMAT_LABEL: Record<ColorFormat, string> = {
  hex: "Hex",
  rgb: "RGB",
  hsl: "HSL",
  oklch: "OKLCH",
  p3: "Display P3",
};

const TARGETS = { "WCAG 2": "wcag", "WCAG 2 + APCA": "apca" } as const;
type TargetLabel = keyof typeof TARGETS;
const TARGET_LABELS = Object.keys(TARGETS) as TargetLabel[];
const labelOf = (target: ContrastTarget): TargetLabel =>
  TARGET_LABELS.find((label) => TARGETS[label] === target) ?? "WCAG 2";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const fixed = (value: number, digits: number) => value.toFixed(digits);
/**
 * Slider positions, rounded. Node and the browser disagree in the last bit of
 * the cube roots behind OKLCH, which would otherwise make the server-rendered
 * track fill differ from the hydrated one.
 */
const position = (value: number, digits: number) => Number(value.toFixed(digits));

/** A slider track painted with the colours the slider would produce. */
function track(stops: readonly string[], height = 10): React.CSSProperties {
  const list = stops.join(", ");
  return {
    "--palette-track": `linear-gradient(to right, ${list})`,
    "--palette-track-rtl": `linear-gradient(to left, ${list})`,
    "--slider-track-height": `${height}px`,
  } as React.CSSProperties;
}

function sample(count: number, at: (t: number) => Oklch): string[] {
  return Array.from({ length: count }, (_, index) => oklchToHex(at(index / (count - 1))));
}

const TRACK_CLASS = "bg-[image:var(--palette-track)] rtl:bg-[image:var(--palette-track-rtl)]";

export interface PaletteSeedProps {
  seed: Oklch;
  text: string;
  onText: (text: string) => void;
  onOklch: (color: Oklch) => void;
  onHex: (hex: string) => void;
  /** Restores the field to the active seed after a half-typed value. */
  onRevert: () => void;
  defaultSeed: string;
  name: string;
  nameError: string | null;
  onName: (name: string) => void;
  target: ContrastTarget;
  onTarget: (target: ContrastTarget) => void;
}

export function PaletteSeed({
  seed,
  text,
  onText,
  onOklch,
  onHex,
  onRevert,
  defaultSeed,
  name,
  nameError,
  onName,
  target,
  onTarget,
}: PaletteSeedProps) {
  const parsed = React.useMemo(() => parseColor(text), [text]);
  const hex = oklchToHex(seed);
  const gamut = gamutOf(seed);
  const srgbMax = maxChroma(seed.l, seed.h, "srgb");
  const p3Max = maxChroma(seed.l, seed.h, "p3");

  const tracks = React.useMemo(
    () => ({
      l: track(sample(11, (t) => ({ ...seed, l: t }))),
      c: track(sample(9, (t) => ({ ...seed, c: t * 0.4 }))),
      h: track(sample(13, (t) => ({ ...seed, h: t * 360 }))),
    }),
    [seed],
  );

  const presets = React.useMemo(
    () => HUES.map((hue) => ({ ...hue, hex: oklchToHex({ l: 0.58, c: 0.19, h: hue.h }) })),
    [],
  );

  const onFieldKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      onRevert();
      return;
    }
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const step = (event.shiftKey ? 0.05 : 0.01) * (event.key === "ArrowUp" ? 1 : -1);
    onOklch({ ...seed, l: clamp(Number((seed.l + step).toFixed(4)), 0, 1) });
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-12">
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <label className="text-muted-foreground text-xs" htmlFor="palette-seed">
            Colour
          </label>
          <div className="flex items-center gap-2">
            <ColorPickerPopover
              onChange={onHex}
              triggerClassName="size-10 shrink-0 rounded-md"
              value={hex}
            />
            <Input
              aria-describedby="palette-seed-status"
              aria-invalid={parsed ? undefined : true}
              autoComplete="off"
              className="font-mono"
              id="palette-seed"
              onChange={(event) => onText(event.target.value)}
              onKeyDown={onFieldKey}
              spellCheck={false}
              value={text}
            />
          </div>
          <div
            aria-live="polite"
            className="flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1 text-xs"
            id="palette-seed-status"
          >
            {parsed ? (
              <>
                <Chip>{FORMAT_LABEL[parsed.format]}</Chip>
                {gamut === "srgb" ? (
                  <Chip tone="pass">sRGB</Chip>
                ) : gamut === "p3" ? (
                  <Chip tone="warn">P3 only</Chip>
                ) : (
                  <Chip tone="fail">Beyond P3</Chip>
                )}
                <span className="text-muted-foreground">
                  {gamut === "srgb"
                    ? `Exact in sRGB as ${hex}.`
                    : `sRGB screens get ${hex}; the ladder keeps the lightness and hue.`}
                </span>
              </>
            ) : (
              <span className="text-destructive-strong">
                Not a colour yet. Hex, rgb(), hsl(), oklch() and color(display-p3) all work.
              </span>
            )}
          </div>
        </div>

        <fieldset className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0">
          <legend className="mb-3 p-0 text-muted-foreground text-xs">
            Perceptual controls, OKLCH
          </legend>
          <Slider
            className={TRACK_CLASS}
            formatValue={(value) => fixed(value, 3)}
            label="Lightness"
            max={1}
            min={0}
            onValueChange={(value: number) => onOklch({ ...seed, l: value })}
            step={0.005}
            style={{ ...tracks.l, "--slider-thumb-background": hex } as React.CSSProperties}
            value={position(seed.l, 4)}
          />
          <div className="flex flex-col gap-1.5">
            <Slider
              className={TRACK_CLASS}
              formatValue={(value) => fixed(value, 3)}
              label="Chroma"
              max={0.4}
              min={0}
              onValueChange={(value: number) => onOklch({ ...seed, c: value })}
              step={0.001}
              style={{ ...tracks.c, "--slider-thumb-background": hex } as React.CSSProperties}
              value={position(seed.c, 4)}
            />
            <p className="m-0 text-muted-foreground text-xs tabular-nums">
              At this lightness and hue sRGB holds chroma up to {fixed(srgbMax, 3)}, Display P3 up
              to {fixed(p3Max, 3)}.
            </p>
          </div>
          <Slider
            className={TRACK_CLASS}
            formatValue={(value) => `${fixed(value, 1)}°`}
            label="Hue"
            max={360}
            min={0}
            onValueChange={(value: number) => onOklch({ ...seed, h: value })}
            step={0.5}
            style={{ ...tracks.h, "--slider-thumb-background": hex } as React.CSSProperties}
            value={position(seed.h, 2)}
          />
          <p className="m-0 flex flex-wrap items-center gap-1.5 text-muted-foreground text-xs">
            In the colour field, <Kbd>↑</Kbd> <Kbd>↓</Kbd> nudge lightness by 0.01, <Kbd>Shift</Kbd>{" "}
            by 0.05; <Kbd>Esc</Kbd> puts back the last valid colour.
          </p>
        </fieldset>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-2 p-0 text-muted-foreground text-xs">Start from a hue</legend>
          <div className="flex flex-wrap gap-1.5">
            <PresetButton hex={defaultSeed} label="Nebutra" onPick={onHex} />
            {presets.map((preset) => (
              <PresetButton
                hex={preset.hex}
                key={preset.label}
                label={preset.label}
                onPick={onHex}
              />
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label className="text-muted-foreground text-xs" htmlFor="palette-name">
            Token name
          </label>
          <Input
            aria-describedby="palette-name-status"
            aria-invalid={nameError ? true : undefined}
            autoComplete="off"
            className="font-mono"
            id="palette-name"
            onChange={(event) => onName(event.target.value.trim())}
            spellCheck={false}
            value={name}
          />
          <p
            aria-live="polite"
            className={cn(
              "m-0 min-h-4 text-xs",
              nameError ? "text-destructive-strong" : "text-muted-foreground",
            )}
            id="palette-name-status"
          >
            {nameError ?? (
              <>
                Exported as <code className="font-mono">--{name}-1</code> to{" "}
                <code className="font-mono">--{name}-12</code>.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <p className="m-0 text-muted-foreground text-xs" id="palette-target">
            Text steps aim at
          </p>
          <Segmented
            className="w-fit"
            label="Contrast target for the text steps"
            onValueChange={(label) => onTarget(TARGETS[label])}
            options={TARGET_LABELS}
            value={labelOf(target)}
          />
          <p className="m-0 text-muted-foreground text-xs">
            {target === "apca"
              ? "Steps 11 and 12 also reach APCA Lc 60 and 75 on step 2, so they come out darker in light mode and lighter in dark."
              : "Steps 11 and 12 clear WCAG 2 AA on step 2. APCA is still measured below, just not steered."}
          </p>
        </div>
      </div>
    </div>
  );
}

function PresetButton({
  hex,
  label,
  onPick,
}: {
  hex: string;
  label: string;
  onPick: (hex: string) => void;
}) {
  return (
    <Button
      aria-label={`Use a ${label === "Nebutra" ? "Nebutra brand" : label.toLowerCase()} seed`}
      onClick={() => onPick(hex)}
      size="sm"
      variant="outline"
    >
      <span
        aria-hidden="true"
        className="size-3 shrink-0 rounded-full ring-1 ring-border ring-inset"
        // Generated colour: the hue this button picks.
        style={{ backgroundColor: hex }}
      />
      {label}
    </Button>
  );
}
