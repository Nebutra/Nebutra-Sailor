"use client";

import { ChevronDown, RotateCounterClockwise } from "@nebutra/icons";
import {
  PRESET_DENSITIES,
  PRESET_HEADINGS,
  PRESET_MODES,
  PRESET_MONOS,
  PRESET_NEUTRALS,
  PRESET_RADII,
  PRESET_SANS,
  PRESET_WEIGHTS,
  type Preset,
} from "@nebutra/tokens/preset";
import {
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  ColorPickerPopover,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";

/**
 * The knobs a preset turns — one control per knob, each offering exactly the
 * choices the preset code can store (@nebutra/tokens/preset knobs).
 *
 * Four are in front (accent, neutrals, radius, density): the ones that change
 * what a page reads as. The rest wait under "More". A knob left alone follows
 * the language and says "Default"; a knob turned offers "Reset" instead.
 */

type Knob = Exclude<keyof Preset, "base">;

/** A handful of starting points; any color can be picked or typed. */
const SWATCHES = [
  "#2e65ee",
  "#7c3aed",
  "#db2777",
  "#dc2626",
  "#ea580c",
  "#16a34a",
  "#0891b2",
  "#18191c",
];

const HEX_3_RE = /^#?([0-9a-f]{3})$/i;
const HEX_6_RE = /^#?([0-9a-f]{6})$/i;

/**
 * Normalize a 3- or 6-digit hex color input (with or without leading `#`)
 * to canonical lowercase `#rrggbb`. Returns `null` for partial/invalid input.
 */
export function normalizeHexInput(raw: string): string | null {
  const trimmed = raw.trim();
  const six = HEX_6_RE.exec(trimmed);
  if (six?.[1]) return `#${six[1].toLowerCase()}`;
  const three = HEX_3_RE.exec(trimmed);
  if (three?.[1]) {
    const [r, g, b] = three[1].toLowerCase();
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return null;
}

/** Knobs that sit under "More". */
const SECONDARY_KNOBS: readonly Knob[] = [
  "sans",
  "heading",
  "headingWeight",
  "mono",
  "mode",
  "tintLogo",
];

/** Off unless asked: a language's brand color belongs to its own mark, not yours. */
const LOGO_TINT = ["off", "on"] as const;

type TranslatedValueKey =
  | "base"
  | "none"
  | "sm"
  | "md"
  | "lg"
  | "full"
  | "cool"
  | "neutral"
  | "warm"
  | "compact"
  | "comfortable"
  | "spacious"
  | "light"
  | "dark"
  | "off"
  | "on"
  | "sans";

const TRANSLATED_VALUE_KEYS = new Set<TranslatedValueKey>([
  "base",
  "none",
  "sm",
  "md",
  "lg",
  "full",
  "cool",
  "neutral",
  "warm",
  "compact",
  "comfortable",
  "spacious",
  "light",
  "dark",
  "off",
  "on",
  "sans",
]);

function isTranslatedValueKey(key: string): key is TranslatedValueKey {
  return TRANSLATED_VALUE_KEYS.has(key as TranslatedValueKey);
}

/** How many knobs differ from the language. */
export const changedKnobs = (preset: Preset) =>
  (Object.keys(preset) as Array<keyof Preset>).filter((k) => k !== "base").length;

function Row({
  title,
  changed,
  onReset,
  defaultLabel,
  resetLabel,
  resetAriaLabel,
  children,
}: {
  title: string;
  changed: boolean;
  onReset: () => void;
  defaultLabel: string;
  resetLabel: string;
  resetAriaLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex h-6 min-w-0 items-center justify-between gap-3">
        <span className="min-w-0 truncate font-medium text-foreground text-xs">{title}</span>
        {changed ? (
          <Button
            type="button"
            variant="ghost"
            size="tiny"
            onClick={onReset}
            aria-label={resetAriaLabel}
            prefix={<RotateCounterClockwise className="size-3.5" />}
            className="-mr-2 shrink-0 whitespace-nowrap text-muted-foreground hover:text-foreground"
          >
            {resetLabel}
          </Button>
        ) : (
          <span className="shrink-0 whitespace-nowrap text-2xs text-muted-foreground">
            {defaultLabel}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

/** A segmented choice. Untouched ("base") shows nothing pressed: the language decides. */
function Segmented<T extends string | number>({
  ariaLabel,
  value,
  options,
  formatLabel,
  numeric,
  onChange,
}: {
  ariaLabel: string;
  value: T | undefined;
  options: readonly T[];
  formatLabel: (option: T) => string;
  numeric?: boolean;
  onChange: (value: T) => void;
}) {
  const choices = options.filter((o) => o !== "base");
  return (
    <ToggleGroup
      type="single"
      aria-label={ariaLabel}
      value={value === undefined ? "" : String(value)}
      onValueChange={(next) => {
        const match = choices.find((o) => String(o) === next);
        if (match !== undefined) onChange(match);
      }}
      className="flex w-full rounded-[var(--radius-md)] border border-border bg-muted p-0.5"
    >
      {choices.map((option) => (
        <ToggleGroupItem
          key={String(option)}
          value={String(option)}
          className={cn(
            "h-7 min-w-0 flex-1 whitespace-nowrap rounded-[max(2px,calc(var(--radius-md)-2px))] px-1.5 text-2xs hover:text-foreground",
            numeric && "tabular-nums",
          )}
        >
          {formatLabel(option)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function Choice<T extends string | number>({
  ariaLabel,
  value,
  options,
  formatLabel,
  onChange,
}: {
  ariaLabel: string;
  value: T | "base";
  options: readonly T[];
  formatLabel: (option: T | "base") => string;
  onChange: (value: T) => void;
}) {
  return (
    <Select
      value={String(value)}
      onValueChange={(next) => {
        const match = options.find((o) => String(o) === next);
        if (match !== undefined) onChange(match);
      }}
    >
      <SelectTrigger size="small" className="h-8 w-full" aria-label={ariaLabel}>
        <SelectValue>{formatLabel(value)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={String(option)} value={String(option)}>
            {formatLabel(option)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Hex color field with local draft state so typing, Backspace, and pasting
 * with or without `#` work smoothly while live-applying valid 3- or 6-digit hex.
 */
function ExactAccentInput({
  color,
  ariaLabel,
  placeholder,
  onApply,
}: {
  color: string | undefined;
  ariaLabel: string;
  placeholder: string;
  onApply: (hex: string | undefined) => void;
}) {
  const [draft, setDraft] = useState(color ?? "");
  const lastAppliedRef = useRef<string | undefined>(color);

  useEffect(() => {
    if (color !== lastAppliedRef.current) {
      lastAppliedRef.current = color;
      setDraft(color ?? "");
    }
  }, [color]);

  const commitDraft = () => {
    const trimmed = draft.trim();
    if (trimmed === "") {
      lastAppliedRef.current = undefined;
      setDraft("");
      if (color !== undefined) onApply(undefined);
      return;
    }
    const normalized = normalizeHexInput(trimmed);
    if (normalized) {
      lastAppliedRef.current = normalized;
      setDraft(normalized);
      if (color !== normalized) onApply(normalized);
    } else {
      lastAppliedRef.current = color;
      setDraft(color ?? "");
    }
  };

  return (
    <Input
      aria-label={ariaLabel}
      size="sm"
      placeholder={placeholder}
      spellCheck={false}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      maxLength={9}
      value={draft}
      onValueChange={(value) => {
        setDraft(value);
        if (value.trim() === "") {
          lastAppliedRef.current = undefined;
          onApply(undefined);
          return;
        }
        const normalized = normalizeHexInput(value);
        if (normalized) {
          lastAppliedRef.current = normalized;
          onApply(normalized);
        }
      }}
      onBlur={commitDraft}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commitDraft();
        }
      }}
      className="font-mono tabular-nums"
    />
  );
}

export function StudioKnobs({
  preset,
  onChange,
  onResetAll,
}: {
  preset: Preset;
  onChange: (next: Preset) => void;
  onResetAll?: () => void;
}) {
  const t = useTranslations("sailorStudio");
  const set = <K extends Knob>(key: K, value: Preset[K] | "base" | undefined) => {
    const next: Record<string, unknown> = { ...preset };
    if (value === undefined || value === "base") delete next[key];
    else next[key] = value;
    onChange(next as unknown as Preset);
  };
  const reset = (key: Knob) => () => set(key, undefined);
  const handleResetAll = () => {
    if (onResetAll) onResetAll();
    else onChange({ base: preset.base });
  };

  const formatOption = (value: string | number) => {
    const key = String(value);
    return isTranslatedValueKey(key) ? t(`knobs.values.${key}`) : key;
  };

  const color = preset.brandColor;
  const custom = color !== undefined && !SWATCHES.includes(color);
  const totalChanged = changedKnobs(preset);
  const moreChanged = SECONDARY_KNOBS.filter((k) => preset[k] !== undefined).length;
  const [moreOpen, setMoreOpen] = useState(moreChanged > 0);
  const defaultLabel = t("knobs.default");
  const resetLabel = t("knobs.reset");

  return (
    <div className="grid min-w-0 gap-5">
      {totalChanged > 0 ? (
        <div className="flex min-w-0 items-center justify-between gap-2 rounded-[var(--radius-md)] border border-border/80 bg-muted/40 px-2.5 py-1.5">
          <span className="min-w-0 truncate text-2xs text-muted-foreground tabular-nums">
            {t("knobs.customizedCount", { count: totalChanged })}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="tiny"
            onClick={handleResetAll}
            prefix={<RotateCounterClockwise className="size-3.5" />}
            className="-mr-1 shrink-0 whitespace-nowrap text-muted-foreground hover:text-foreground"
          >
            {t("knobs.resetAll")}
          </Button>
        </div>
      ) : null}

      <Row
        title={t("knobs.accentColor")}
        changed={color !== undefined}
        onReset={reset("brandColor")}
        defaultLabel={defaultLabel}
        resetLabel={resetLabel}
        resetAriaLabel={t("aria.resetKnob", { title: t("knobs.accentColor") })}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <ToggleGroup
            type="single"
            aria-label={t("aria.accentColor")}
            value={custom ? "custom" : (color ?? "")}
            onValueChange={(next) => {
              const normalized = typeof next === "string" ? normalizeHexInput(next) : null;
              if (normalized) set("brandColor", normalized);
            }}
            className="flex flex-wrap items-center gap-1.5 bg-transparent p-0"
          >
            {SWATCHES.map((swatch) => (
              <Tooltip key={swatch}>
                <TooltipTrigger asChild>
                  <ToggleGroupItem
                    value={swatch}
                    aria-label={t("aria.accentSwatch", { hex: swatch })}
                    className="size-7 min-w-0 rounded-full border-2 border-transparent p-0 ring-1 ring-border ring-inset transition-[border-color,transform] duration-micro ease-out data-[state=on]:border-foreground"
                    style={{ background: swatch }}
                  />
                </TooltipTrigger>
                <TooltipContent side="bottom" className="font-mono text-2xs tabular-nums">
                  {swatch}
                </TooltipContent>
              </Tooltip>
            ))}
          </ToggleGroup>
          {/* Any color: the swatch opens the themed picker. */}
          <ColorPickerPopover
            value={color ?? "#2e65ee"}
            onChange={(hex) => set("brandColor", hex.toLowerCase())}
            side="bottom"
            align="start"
            labels={{ trigger: t("aria.pickAnyAccent") }}
            triggerClassName="size-7"
            triggerSelected={custom}
            triggerFill={
              custom
                ? undefined
                : "conic-gradient(in oklch longer hue, oklch(0.72 0.19 0), oklch(0.72 0.19 0))"
            }
          />
        </div>
      </Row>

      <Row
        title={t("knobs.neutrals")}
        changed={preset.neutral !== undefined}
        onReset={reset("neutral")}
        defaultLabel={defaultLabel}
        resetLabel={resetLabel}
        resetAriaLabel={t("aria.resetKnob", { title: t("knobs.neutrals") })}
      >
        <Segmented
          ariaLabel={t("aria.neutrals")}
          value={preset.neutral}
          options={PRESET_NEUTRALS}
          formatLabel={formatOption}
          onChange={(v) => set("neutral", v)}
        />
      </Row>

      <Row
        title={t("knobs.cornerRadius")}
        changed={preset.radius !== undefined}
        onReset={reset("radius")}
        defaultLabel={defaultLabel}
        resetLabel={resetLabel}
        resetAriaLabel={t("aria.resetKnob", { title: t("knobs.cornerRadius") })}
      >
        <Segmented
          ariaLabel={t("aria.cornerRadius")}
          value={preset.radius}
          options={PRESET_RADII}
          formatLabel={formatOption}
          onChange={(v) => set("radius", v)}
        />
      </Row>

      <Row
        title={t("knobs.density")}
        changed={preset.density !== undefined}
        onReset={reset("density")}
        defaultLabel={defaultLabel}
        resetLabel={resetLabel}
        resetAriaLabel={t("aria.resetKnob", { title: t("knobs.density") })}
      >
        <Segmented
          ariaLabel={t("aria.density")}
          value={preset.density}
          options={PRESET_DENSITIES}
          formatLabel={formatOption}
          onChange={(v) => set("density", v)}
        />
      </Row>

      <Collapsible
        open={moreOpen}
        onOpenChange={setMoreOpen}
        className="border-border/70 border-t pt-3"
      >
        <CollapsibleTrigger className="flex h-8 w-full min-w-0 items-center justify-between gap-2 rounded-[var(--radius-md)] text-left font-medium text-muted-foreground text-xs transition-colors hover:text-foreground">
          <span className="min-w-0 truncate">
            {t("knobs.moreTrigger")}
            {moreChanged > 0 ? (
              <span className="ml-1.5 text-foreground tabular-nums">
                {t("knobs.moreChanged", { count: moreChanged })}
              </span>
            ) : null}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 transition-transform duration-flow",
              moreOpen && "rotate-180",
            )}
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="grid gap-5 pt-3">
            <Row
              title={t("knobs.exactAccent")}
              changed={color !== undefined}
              onReset={reset("brandColor")}
              defaultLabel={defaultLabel}
              resetLabel={resetLabel}
              resetAriaLabel={t("aria.resetKnob", { title: t("knobs.exactAccent") })}
            >
              <ExactAccentInput
                color={color}
                ariaLabel={t("aria.accentColorHex")}
                placeholder={t("knobs.hexPlaceholder")}
                onApply={(hex) => set("brandColor", hex)}
              />
            </Row>
            <Row
              title={t("knobs.bodyFace")}
              changed={preset.sans !== undefined}
              onReset={reset("sans")}
              defaultLabel={defaultLabel}
              resetLabel={resetLabel}
              resetAriaLabel={t("aria.resetKnob", { title: t("knobs.bodyFace") })}
            >
              <Choice
                ariaLabel={t("aria.bodyFace")}
                value={preset.sans ?? "base"}
                options={PRESET_SANS}
                formatLabel={formatOption}
                onChange={(v) => set("sans", v)}
              />
            </Row>
            <Row
              title={t("knobs.headingFace")}
              changed={preset.heading !== undefined}
              onReset={reset("heading")}
              defaultLabel={defaultLabel}
              resetLabel={resetLabel}
              resetAriaLabel={t("aria.resetKnob", { title: t("knobs.headingFace") })}
            >
              <Choice
                ariaLabel={t("aria.headingFace")}
                value={preset.heading ?? "base"}
                options={PRESET_HEADINGS}
                formatLabel={formatOption}
                onChange={(v) => set("heading", v)}
              />
            </Row>
            <Row
              title={t("knobs.headingWeight")}
              changed={preset.headingWeight !== undefined}
              onReset={reset("headingWeight")}
              defaultLabel={defaultLabel}
              resetLabel={resetLabel}
              resetAriaLabel={t("aria.resetKnob", { title: t("knobs.headingWeight") })}
            >
              <Segmented
                ariaLabel={t("aria.headingWeight")}
                value={preset.headingWeight}
                options={PRESET_WEIGHTS}
                formatLabel={formatOption}
                numeric
                onChange={(v) => set("headingWeight", v)}
              />
            </Row>
            <Row
              title={t("knobs.codeFace")}
              changed={preset.mono !== undefined}
              onReset={reset("mono")}
              defaultLabel={defaultLabel}
              resetLabel={resetLabel}
              resetAriaLabel={t("aria.resetKnob", { title: t("knobs.codeFace") })}
            >
              <Choice
                ariaLabel={t("aria.codeFace")}
                value={preset.mono ?? "base"}
                options={PRESET_MONOS}
                formatLabel={formatOption}
                onChange={(v) => set("mono", v)}
              />
            </Row>
            <Row
              title={t("knobs.firstVisitIn")}
              changed={preset.mode !== undefined}
              onReset={reset("mode")}
              defaultLabel={defaultLabel}
              resetLabel={resetLabel}
              resetAriaLabel={t("aria.resetKnob", { title: t("knobs.firstVisitIn") })}
            >
              <Segmented
                ariaLabel={t("aria.firstVisitMode")}
                value={preset.mode}
                options={PRESET_MODES}
                formatLabel={formatOption}
                onChange={(v) => set("mode", v)}
              />
            </Row>
            <Row
              title={t("knobs.tintLogo")}
              changed={preset.tintLogo !== undefined}
              onReset={reset("tintLogo")}
              defaultLabel={defaultLabel}
              resetLabel={resetLabel}
              resetAriaLabel={t("aria.resetKnob", { title: t("knobs.tintLogo") })}
            >
              <Segmented
                ariaLabel={t("aria.tintLogo")}
                value={preset.tintLogo ? "on" : "off"}
                options={LOGO_TINT}
                formatLabel={formatOption}
                onChange={(v) => set("tintLogo", v === "on" ? true : undefined)}
              />
            </Row>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
