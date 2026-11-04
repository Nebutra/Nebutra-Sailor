"use client";

import { Check, Copy, Download } from "@nebutra/icons";
import { Button } from "@nebutra/ui/primitives";
import * as React from "react";
import {
  EXPORT_FORMATS,
  type ExportFormat,
  type ExportScale,
  exportFile,
} from "@/lib/color/export";
import type { Mode } from "@/lib/color/scale";
import { useCopy } from "@/lib/use-copy";
import { Segmented } from "./segmented";

const FORMAT_LABELS = EXPORT_FORMATS.map((entry) => entry.label);
const formatOf = (label: string): ExportFormat =>
  EXPORT_FORMATS.find((entry) => entry.label === label)?.id ?? "css";

const NOTES: Record<ExportFormat, string> = {
  css: "Light on :root, dark on .dark, and a P3 override for the steps a wide-gamut screen shows richer.",
  tailwind:
    "The same variables, then @theme inline, so Tailwind v4 generates bg-brand-9, text-danger-11 and the rest.",
  dtcg: "W3C Design Tokens: each step is a color token with OKLCH components and the sRGB hex as its fallback, light and dark as sibling groups. Wide steps carry their P3 colour in the components.",
  figma:
    "One file per mode, in the DTCG shape Figma's variable import reads: sRGB components, a $type on every token.",
  ts: "sRGB hex by role, mode and step as a const object, for code that cannot read CSS variables.",
};

const MODES = { Light: "light", Dark: "dark" } as const;
type ModeLabel = keyof typeof MODES;

/** The palette as a file a repo or a design tool can take. */
export function PaletteExport({ scales }: { scales: readonly ExportScale[] }) {
  const [label, setLabel] = React.useState<string>(FORMAT_LABELS[0] ?? "CSS");
  const [modeLabel, setModeLabel] = React.useState<ModeLabel>("Light");
  const format = formatOf(label);
  const mode: Mode = MODES[modeLabel];
  const { copied, copy } = useCopy();

  const file = React.useMemo(() => exportFile(format, scales, mode), [format, scales, mode]);
  const copyKey = `${format}-${mode}`;

  const download = () => {
    const url = URL.createObjectURL(new Blob([file.text], { type: file.mime }));
    const link = document.createElement("a");
    link.href = url;
    link.download = file.filename;
    link.click();
    // Give the browser a tick to start the download before the URL goes.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Segmented
          label="Export format"
          onValueChange={setLabel}
          options={FORMAT_LABELS}
          value={label}
        />
        {format === "figma" ? (
          <Segmented
            label="Figma mode"
            onValueChange={setModeLabel}
            options={Object.keys(MODES) as ModeLabel[]}
            value={modeLabel}
          />
        ) : null}
      </div>
      <p className="m-0 max-w-3xl text-muted-foreground text-sm">{NOTES[format]}</p>
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-border border-b px-3 py-2">
          <span className="min-w-0 truncate font-mono text-muted-foreground text-xs">
            <bdi>{file.filename}</bdi>
            <span className="ms-2 tabular-nums">{file.text.split("\n").length - 1} lines</span>
          </span>
          <div className="flex items-center gap-2">
            <Button onClick={download} size="sm" variant="ghost">
              <Download size={14} />
              Download
            </Button>
            <Button onClick={() => void copy(file.text, copyKey)} size="sm" variant="outline">
              {copied === copyKey ? <Check size={14} /> : <Copy size={14} />}
              {copied === copyKey ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
        <pre
          className="m-0 max-h-96 overflow-auto p-4 font-mono text-foreground text-xs leading-relaxed"
          dir="ltr"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region has to be reachable by keyboard.
          tabIndex={0}
        >
          <code>{file.text}</code>
        </pre>
      </div>
    </div>
  );
}
