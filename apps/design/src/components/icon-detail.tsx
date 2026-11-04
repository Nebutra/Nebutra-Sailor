"use client";

import { Check, Copy, Download } from "@nebutra/icons";
import {
  Button,
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { useCopy } from "@/lib/use-copy";
import {
  CATEGORIES,
  type CatalogEntry,
  DRAWINGS,
  wordsFor,
} from "../app/(foundations)/icons/_lib/icon-catalog";
import {
  currentColorOf,
  downloadBlob,
  downloadText,
  rootVarResolver,
  svgToPng,
} from "../app/(foundations)/icons/_lib/icon-export";
import type { IconRecord } from "../app/(foundations)/icons/_lib/icon-registry";
import {
  type IconBoxState,
  type IconLook,
  importLine,
  jsxSnippet,
  strokeOverride,
} from "../app/(foundations)/icons/_lib/icon-settings";
import { PNG_SCALES, pngPlan, serializeSvg } from "../app/(foundations)/icons/_lib/icon-svg";
import { StrokeControls } from "./icon-controls";

/**
 * The detail panel: one icon at the current settings, and every way to take it.
 *
 * A non-modal sheet on the inline end, so the grid stays usable beside it: a
 * click on another cell swaps the icon in place. Focus moves into the panel
 * only when it was opened from the keyboard, and goes back to the cell only if
 * it was inside the panel when it closed.
 *
 * Copied SVG keeps `currentColor`, so it takes the colour of wherever it is
 * pasted. A downloaded file has nothing around it, so it is written with the
 * colour the preview shows right now and with the set's `var(--ds-…)` colours
 * resolved.
 */

type Patch = (next: Partial<IconBoxState>) => void;

function list(values: readonly (string | number)[]): string {
  if (values.length <= 1) return String(values[0] ?? "");
  return `${values.slice(0, -1).join(", ")} and ${values.at(-1)}`;
}

/** What the drawing is, and so what the stroke controls can do to it. */
function drawingNote(record: IconRecord, entry: CatalogEntry): string {
  const { drawing } = record;
  if (drawing.kind === "fill") {
    return "Drawn as filled outlines. There is no stroke, so width, cap and join are off; size and colour apply.";
  }
  if (drawing.kind === "color") {
    return "Carries its own colours. Only the parts drawn in currentColor follow the colour control, and the stroke is not editable.";
  }
  if (entry.category === "brands") {
    return "A brand mark drawn with strokes. Its proportions belong to its owner, so the stroke is not editable.";
  }
  const shapes = drawing.stroked === 1 ? "1 shape" : `${drawing.stroked} shapes`;
  const filled = drawing.filled > 0 ? " Filled parts keep their outline." : "";
  return `Stroked: ${shapes} at width ${list(drawing.widths)}, ${list(drawing.caps)} caps, ${list(drawing.joins)} joins as shipped.${filled}`;
}

function CodeField({
  label,
  code,
  copyKey,
  copied,
  onCopy,
  name,
}: {
  label: string;
  code: string;
  copyKey: string;
  copied: string | null;
  onCopy: (text: string, key: string) => void;
  name: string;
}) {
  const done = copied === copyKey;
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex items-center justify-between gap-2 border-border border-b bg-muted/40 py-1 ps-3 pe-1">
        <span className="text-muted-foreground text-xs">{label}</span>
        <Button
          aria-label={`Copy ${label} for ${name}`}
          onClick={() => onCopy(code, copyKey)}
          size="tiny"
          variant="ghost"
        >
          {done ? <Check size={12} /> : <Copy size={12} />}
          {done ? "Copied" : "Copy"}
        </Button>
      </div>
      {/* Code reads left to right in an RTL page too. */}
      <pre
        className="m-0 max-h-48 overflow-auto whitespace-pre-wrap p-3 text-start font-mono text-foreground text-xs leading-relaxed [overflow-wrap:anywhere]"
        dir="ltr"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export interface IconDetailProps {
  record: IconRecord | null;
  entry: CatalogEntry | null;
  state: IconLook;
  patch: Patch;
  toneClass: string;
  strokeClassName: string;
  glyphStyle: React.CSSProperties;
  /** Set by the grid just before opening: whether focus should move into the panel. */
  focusOnOpen: React.RefObject<boolean>;
  cellId: (name: string) => string;
  onClose: () => void;
}

export const IconDetail = React.memo(function IconDetail({
  record: current,
  entry: currentEntry,
  state,
  patch,
  toneClass,
  strokeClassName,
  glyphStyle,
  focusOnOpen,
  cellId,
  onClose,
}: IconDetailProps) {
  const { copied, copy } = useCopy();
  const popupRef = React.useRef<HTMLDivElement>(null);
  const glyphRef = React.useRef<HTMLSpanElement>(null);
  // Read when the close starts: by the time Base UI asks where focus goes, the
  // panel has unmounted and focus has already left it.
  const closedFromInside = React.useRef(false);
  const [busy, setBusy] = React.useState<string | null>(null);

  // Keep the last icon while the panel animates closed, so it does not empty out mid-slide.
  const last = React.useRef<{ record: IconRecord; entry: CatalogEntry } | null>(null);
  if (current && currentEntry) last.current = { record: current, entry: currentEntry };
  const shown = last.current;
  const open = current !== null;

  const stroke = shown?.record.strokeEditable ? strokeOverride(state) : null;

  const svgFor = React.useCallback(
    (size: number, baked: boolean) => {
      if (!shown) return "";
      return serializeSvg(shown.record.tree, {
        size,
        stroke,
        paint: baked ? currentColorOf(glyphRef.current) : null,
        resolveVar: baked ? rootVarResolver() : null,
      });
    },
    [shown, stroke],
  );

  if (!shown) return null;
  const { record, entry } = shown;
  const { name, Icon } = record;
  const category = CATEGORIES.find((each) => each.id === entry.category)?.label;
  const drawing = DRAWINGS.find((each) => each.id === entry.drawing)?.label;
  const words = wordsFor(name);
  const also = [...new Set([...words.aliases, ...words.keywords])];
  const svg = svgFor(state.size, false);
  const snippets = [
    { key: "import", label: "Import", code: importLine([name]) },
    {
      key: "jsx",
      label: "JSX",
      code: jsxSnippet(name, state, { strokeEditable: record.strokeEditable }),
    },
    { key: "svg", label: "SVG", code: svg },
  ];

  const downloadPng = async (scale: (typeof PNG_SCALES)[number]) => {
    const plan = pngPlan(entry.slug, state.size, scale);
    setBusy(`png-${scale}`);
    try {
      downloadBlob(
        await svgToPng(svgFor(plan.width, true), plan.width, plan.height),
        plan.filename,
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet
      modal={false}
      onOpenChange={(next) => {
        if (next) return;
        closedFromInside.current = popupRef.current?.contains(document.activeElement) ?? false;
        onClose();
      }}
      open={open}
    >
      <SheetContent
        closeLabel="Close icon details"
        finalFocus={() => {
          // Back to the cell only from inside the panel; a reader who clicked
          // elsewhere keeps the focus they chose.
          const back = closedFromInside.current;
          closedFromInside.current = false;
          return back ? document.getElementById(cellId(name)) : false;
        }}
        initialFocus={() => focusOnOpen.current}
        noOverlay
        ref={popupRef}
        side="end"
        style={{ ["--sheet-side-width" as string]: "26rem" }}
      >
        <SheetHeader>
          <SheetTitle className="font-mono">{name}</SheetTitle>
          <SheetDescription>
            {category} · {drawing}
          </SheetDescription>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-background p-5">
            {/* The 16-unit box at 12px a unit, with a stronger line every 4 units.
                A drawing does not mirror, so the box is laid out left to right in RTL too. */}
            <div
              className={cn(
                "grid size-[calc(12rem+1px)] place-items-start",
                "bg-[linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px),linear-gradient(to_right,var(--ib-major)_1px,transparent_1px),linear-gradient(to_bottom,var(--ib-major)_1px,transparent_1px)]",
                "bg-[length:12px_12px,12px_12px,48px_48px,48px_48px]",
                toneClass,
                record.strokeEditable && strokeClassName,
              )}
              dir="ltr"
              style={{
                ["--ib-major" as string]:
                  "color-mix(in oklab, var(--color-muted-foreground) 35%, transparent)",
                ...glyphStyle,
              }}
            >
              <span className="contents" data-stroke={record.strokeEditable ? "edit" : undefined}>
                <Icon className="size-48" />
              </span>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground text-xs">
              <span
                className={cn("contents", toneClass, record.strokeEditable && strokeClassName)}
                style={glyphStyle}
              >
                <span
                  className="inline-flex"
                  data-stroke={record.strokeEditable ? "edit" : undefined}
                  ref={glyphRef}
                >
                  <Icon className="size-[var(--ib-size)]" />
                </span>
              </span>
              <span className="tabular-nums">Actual size, {state.size} px</span>
            </div>
          </div>

          <StrokeControls
            disabled={!record.strokeEditable}
            idPrefix="ib-detail"
            note={drawingNote(record, entry)}
            patch={patch}
            style={state}
          />

          {also.length > 0 ? (
            <div className="flex flex-col gap-2">
              <span className="font-medium text-foreground text-sm">Also found by</span>
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {also.map((word) => (
                  <li
                    className="rounded-md border border-border px-1.5 py-0.5 font-mono text-muted-foreground text-xs"
                    key={word}
                  >
                    {word}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-foreground text-sm">Code</span>
              <Button onClick={() => void copy(name, "name")} size="tiny" variant="ghost">
                {copied === "name" ? <Check size={12} /> : <Copy size={12} />}
                {copied === "name" ? "Copied" : "Copy name"}
              </Button>
            </div>
            {snippets.map((snippet) => (
              <CodeField
                code={snippet.code}
                copied={copied}
                copyKey={snippet.key}
                key={snippet.key}
                label={snippet.label}
                name={name}
                onCopy={(text, key) => void copy(text, key)}
              />
            ))}
          </div>
        </SheetBody>
        <SheetFooter className="flex-col items-stretch gap-2 sm:flex-col sm:justify-start">
          <p className="m-0 flex items-center gap-1.5 text-muted-foreground text-xs">
            <Download size={12} />
            <span className="tabular-nums">
              Download in the colour shown. PNG at{" "}
              {list(PNG_SCALES.map((scale) => pngPlan(entry.slug, state.size, scale).width))} px.
            </span>
          </p>
          <div className="grid grid-cols-4 gap-2">
            <Button
              aria-label={`Download SVG, ${state.size} pixels`}
              onClick={() =>
                downloadText(svgFor(state.size, true), `${entry.slug}-${state.size}.svg`)
              }
              size="sm"
              variant="outline"
            >
              SVG
            </Button>
            {PNG_SCALES.map((scale) => {
              const plan = pngPlan(entry.slug, state.size, scale);
              return (
                <Button
                  aria-label={`Download PNG at ${scale}x, ${plan.width} by ${plan.height} pixels`}
                  key={scale}
                  loading={busy === `png-${scale}`}
                  onClick={() => void downloadPng(scale)}
                  size="sm"
                  variant="outline"
                >
                  PNG {scale}x
                </Button>
              );
            })}
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
});
