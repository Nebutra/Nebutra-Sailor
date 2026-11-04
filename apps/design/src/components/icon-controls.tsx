"use client";

import { MagnifyingGlass as Search } from "@nebutra/icons";
import {
  Button,
  Input,
  Kbd,
  Slider,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import {
  CATEGORIES,
  type CategoryId,
  DRAWINGS,
  type SearchResult,
} from "../app/(foundations)/icons/_lib/icon-catalog";
import {
  DEFAULT_STATE,
  type IconBoxState,
  type IconLook,
  type IconStyle,
  LINE_CAPS,
  LINE_JOINS,
  SIZE,
  STROKE,
  TONES,
  type ToneId,
} from "../app/(foundations)/icons/_lib/icon-settings";
import type { DrawingKind, LineCap, LineJoin } from "../app/(foundations)/icons/_lib/icon-svg";

/**
 * The IconBox toolbar: search, the two facets, and the style controls.
 *
 * Every control writes one field of the gallery's state and nothing else, so
 * this file holds no state of its own. The stroke controls are a separate
 * block because the detail panel shows the same three, switched off with the
 * reason when the open icon has no stroke to change.
 */

type Patch = (next: Partial<IconBoxState>) => void;

const SHIPPED = "shipped";
const title = (word: string) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;

/**
 * A label at the start and its control at the end, on one line where it fits.
 * The label never squeezes below its own width: when both do not fit, the
 * control drops to the next line instead of the label breaking mid-phrase. It
 * is `shrink-0` rather than a min-width because the token stylesheet resets
 * min-width on every flex child below 768px.
 */
function Row({
  label,
  labelId,
  hint,
  children,
}: {
  label: string;
  labelId: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex shrink-0 flex-col">
        <span className="whitespace-nowrap font-medium text-foreground text-sm" id={labelId}>
          {label}
        </span>
        {hint ? (
          <span className="whitespace-nowrap text-muted-foreground text-xs">{hint}</span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

// ── search and facets ───────────────────────────────────────────────────────

export const IconSearch = React.memo(function IconSearch({
  query,
  shown,
  total,
  patch,
  inputRef,
}: {
  query: string;
  shown: number;
  total: number;
  patch: Patch;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="relative min-w-0 flex-1 sm:max-w-md">
        <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-muted-foreground">
          <Search size={16} />
        </div>
        <Input
          aria-label="Search icons"
          className="h-10 w-full bg-background ps-9 text-foreground"
          onChange={(event) => patch({ query: event.target.value })}
          placeholder="Search names and synonyms"
          ref={inputRef}
          type="search"
          value={query}
        />
      </div>
      <p
        aria-live="polite"
        className="m-0 shrink-0 whitespace-nowrap text-muted-foreground text-sm tabular-nums"
      >
        {/* Isolated, so an RTL page does not move the number after the words. */}
        <bdi>{shown === total ? `${total} icons` : `${shown} of ${total}`}</bdi>
      </p>
    </div>
  );
});

function Count({ value }: { value: number }) {
  return <span className="text-muted-foreground tabular-nums">{value}</span>;
}

export const IconFacets = React.memo(function IconFacets({
  state,
  counts,
  patch,
}: {
  state: Pick<IconBoxState, "category" | "drawing">;
  counts: Pick<SearchResult, "categories" | "drawings">;
  patch: Patch;
}) {
  const drawing = DRAWINGS.find((entry) => entry.id === state.drawing);
  return (
    <div className="flex flex-col gap-3">
      {/* A phone scrolls the chips sideways rather than stacking four rows of them. */}
      <div className="-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:overflow-visible md:px-0 md:pb-0">
        <ToggleGroup
          aria-label="Category"
          className="md:max-w-full md:flex-wrap md:justify-start"
          onValueChange={(value) => {
            if (typeof value === "string" && value)
              patch({ category: value as CategoryId | "all" });
          }}
          size="sm"
          type="single"
          value={state.category}
        >
          <ToggleGroupItem value="all">
            All <Count value={counts.categories.all} />
          </ToggleGroupItem>
          {CATEGORIES.map((entry) => (
            <ToggleGroupItem
              disabled={counts.categories[entry.id] === 0 && state.category !== entry.id}
              key={entry.id}
              value={entry.id}
            >
              {entry.label} <Count value={counts.categories[entry.id]} />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
        <div className="-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:shrink-0 md:overflow-visible md:px-0 md:pb-0">
          <ToggleGroup
            aria-label="Drawing"
            onValueChange={(value) => {
              if (typeof value === "string" && value)
                patch({ drawing: value as DrawingKind | "all" });
            }}
            size="sm"
            type="single"
            value={state.drawing}
          >
            <ToggleGroupItem value="all">
              Any drawing <Count value={counts.drawings.all} />
            </ToggleGroupItem>
            {DRAWINGS.map((entry) => (
              <ToggleGroupItem
                disabled={counts.drawings[entry.id] === 0 && state.drawing !== entry.id}
                key={entry.id}
                value={entry.id}
              >
                {entry.label} <Count value={counts.drawings[entry.id]} />
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <p className="m-0 text-muted-foreground text-sm">
          {drawing
            ? drawing.description
            : "Most of the set is filled outlines. Width, cap and join apply to stroked icons only."}
        </p>
      </div>
    </div>
  );
});

// ── style ───────────────────────────────────────────────────────────────────

export function StrokeControls({
  style,
  patch,
  disabled,
  note,
  idPrefix,
}: {
  style: IconStyle;
  patch: Patch;
  disabled: boolean;
  /** Why the controls are off, or what they will change. Always shown. */
  note: React.ReactNode;
  idPrefix: string;
}) {
  const changed = style.stroke !== null || style.cap !== null || style.join !== null;
  const noteId = `${idPrefix}-stroke-note`;
  const noteRow = (
    <div className="flex items-start justify-between gap-3">
      <p className="m-0 text-muted-foreground text-sm" id={noteId}>
        {note}
      </p>
      {changed && !disabled ? (
        <Button
          className="shrink-0"
          onClick={() => patch({ stroke: null, cap: null, join: null })}
          size="tiny"
          variant="ghost"
        >
          Reset stroke
        </Button>
      ) : null}
    </div>
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Off, the reason comes first: it is the one thing on this block to read. */}
      {disabled ? noteRow : null}
      <Slider
        aria-describedby={noteId}
        disabled={disabled}
        formatValue={(value: number) => (
          <bdi>{style.stroke === null ? `${value} as shipped` : String(value)}</bdi>
        )}
        label="Stroke width"
        max={STROKE.max}
        min={STROKE.min}
        onValueChange={(value: number) => patch({ stroke: value })}
        showValue
        step={STROKE.step}
        value={style.stroke ?? STROKE.geist}
      />
      <Row label="Line cap" labelId={`${idPrefix}-cap`}>
        <ToggleGroup
          aria-labelledby={`${idPrefix}-cap`}
          disabled={disabled}
          onValueChange={(value) => {
            if (typeof value === "string" && value) {
              patch({ cap: value === SHIPPED ? null : (value as LineCap) });
            }
          }}
          size="sm"
          type="single"
          value={style.cap ?? SHIPPED}
        >
          <ToggleGroupItem value={SHIPPED}>Shipped</ToggleGroupItem>
          {LINE_CAPS.map((cap) => (
            <ToggleGroupItem key={cap} value={cap}>
              {title(cap)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Row>
      <Row label="Line join" labelId={`${idPrefix}-join`}>
        <ToggleGroup
          aria-labelledby={`${idPrefix}-join`}
          disabled={disabled}
          onValueChange={(value) => {
            if (typeof value === "string" && value) {
              patch({ join: value === SHIPPED ? null : (value as LineJoin) });
            }
          }}
          size="sm"
          type="single"
          value={style.join ?? SHIPPED}
        >
          <ToggleGroupItem value={SHIPPED}>Shipped</ToggleGroupItem>
          {LINE_JOINS.map((join) => (
            <ToggleGroupItem key={join} value={join}>
              {title(join)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Row>
      {disabled ? null : noteRow}
    </div>
  );
}

function ToneControl({ tone, patch }: { tone: ToneId; patch: Patch }) {
  const active = TONES.find((entry) => entry.id === tone) ?? TONES[0];
  return (
    <Row
      hint={
        <>
          {active?.label} · <code className="font-mono">{active?.token}</code>
        </>
      }
      label="Colour"
      labelId="ib-tone"
    >
      <ToggleGroup
        aria-labelledby="ib-tone"
        onValueChange={(value) => {
          if (typeof value === "string" && value) patch({ tone: value as ToneId });
        }}
        size="sm"
        type="single"
        value={tone}
      >
        {TONES.map((option) => (
          <ToggleGroupItem aria-label={option.label} key={option.id} value={option.id}>
            <span
              aria-hidden="true"
              className={cn(
                "size-3.5 rounded-full bg-current",
                option.className ?? "text-foreground",
              )}
            />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Row>
  );
}

export const IconStylePanel = React.memo(function IconStylePanel({
  state,
  patch,
  strokeTargets,
}: {
  state: IconLook;
  patch: Patch;
  /** Stroke-editable icons among the results. */
  strokeTargets: number;
}) {
  const changed =
    state.size !== DEFAULT_STATE.size ||
    state.tone !== DEFAULT_STATE.tone ||
    state.grid !== DEFAULT_STATE.grid ||
    state.stroke !== null ||
    state.cap !== null ||
    state.join !== null;
  const strokeNote =
    strokeTargets === 0
      ? "Off: no stroked icon is in view. Filled and multicolour icons have no stroke to change."
      : `Applies to the ${strokeTargets} stroked ${strokeTargets === 1 ? "icon" : "icons"} in view. Filled and multicolour icons have no stroke; brand marks keep their owner's drawing.`;

  return (
    <section
      aria-label="Style"
      className="grid gap-x-10 gap-y-4 rounded-panel border border-border bg-card p-4 sm:p-5 md:grid-cols-2"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <Slider
          formatValue={(value: number) => <bdi>{value} px</bdi>}
          label="Size"
          max={SIZE.max}
          min={SIZE.min}
          onValueChange={(value: number) => patch({ size: value })}
          showValue
          step={SIZE.step}
          value={state.size}
        />
        <ToneControl patch={patch} tone={state.tone} />
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
          <Toggle checked={state.grid} onCheckedChange={(checked) => patch({ grid: checked })}>
            Pixel grid
          </Toggle>
          {changed ? (
            <Button
              onClick={() =>
                patch({
                  size: DEFAULT_STATE.size,
                  tone: DEFAULT_STATE.tone,
                  grid: DEFAULT_STATE.grid,
                  stroke: null,
                  cap: null,
                  join: null,
                })
              }
              size="tiny"
              variant="ghost"
            >
              Reset style
            </Button>
          ) : null}
        </div>
      </div>
      <StrokeControls
        disabled={strokeTargets === 0}
        idPrefix="ib-toolbar"
        note={strokeNote}
        patch={patch}
        style={state}
      />
    </section>
  );
});

/** The grid's keys, for sighted keyboard users; the grid points at it with aria-describedby. */
export const KeyboardHints = React.memo(function KeyboardHints({ id }: { id: string }) {
  const items: [React.ReactNode, string][] = [
    [<Kbd key="k">↑↓←→</Kbd>, "move"],
    [<Kbd key="k">Enter</Kbd>, "open"],
    [
      <span className="inline-flex gap-1" key="k">
        <Kbd>Space</Kbd>
        <Kbd meta>Click</Kbd>
      </span>,
      "select",
    ],
    [<Kbd key="k" shift />, "extend"],
    [
      <Kbd key="k" meta>
        C
      </Kbd>,
      "copy import",
    ],
    [<Kbd key="k">Esc</Kbd>, "close, then clear"],
  ];
  return (
    <p
      className="m-0 hidden flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-xs md:flex"
      id={id}
    >
      {items.map(([keys, action]) => (
        <span className="inline-flex items-center gap-1.5" key={action}>
          {keys}
          {action}
        </span>
      ))}
    </p>
  );
});
