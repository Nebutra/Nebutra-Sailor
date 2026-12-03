"use client";

import { Box, Check, Sparkles } from "@nebutra/icons";
import { Badge } from "@nebutra/ui/primitives";
import type { SubpackageGlyphProps } from "./types";

const LINES: ReadonlyArray<{ kind: "cmd" | "ok" | "ready"; text: string }> = [
  { kind: "cmd", text: "$ npx create-sailor@latest my-app" },
  { kind: "ok", text: "Template ready (Sailor-Template@main)" },
  { kind: "ok", text: "PGlite local DB · zero keys required" },
  { kind: "ok", text: "Apache-2.0 LICENSE + NOTICE written" },
  { kind: "ready", text: "pnpm dev → localhost:3001/welcome" },
];

const TAGS: ReadonlyArray<{ label: string; active: boolean }> = [
  { label: "Apache-2.0", active: true },
  { label: "PGlite", active: false },
  { label: "Zero keys", active: false },
];

export function CreateSailorGlyph(_props: SubpackageGlyphProps) {
  return (
    <div
      style={{ height: 160 }}
      className="relative w-full overflow-hidden dark rounded-[var(--radius-lg)] bg-[oklch(0.16_0.012_250)] text-foreground"
    >
      {/* Title bar — the `dark` class above scopes dark token values to the terminal */}
      <div className="flex items-center justify-between border-b border-foreground/5 px-3 py-1.5">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Box className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono text-[10px]">scaffold</span>
        </div>
        <Badge
          variant="outline"
          className="h-5 border-foreground/10 px-1.5 font-mono text-[10px] tabular-nums text-foreground/60"
        >
          create-sailor@2.1.0
        </Badge>
      </div>

      {/* Session body */}
      <div className="flex flex-col gap-0.5 px-3 py-1.5 font-mono text-[10.5px] leading-[1.35]">
        {LINES.map((line, i) => {
          if (line.kind === "cmd") {
            return (
              <div key={i} className="truncate text-foreground/90">
                {line.text}
              </div>
            );
          }
          if (line.kind === "ok") {
            return (
              <div key={i} className="flex items-center gap-1.5 truncate">
                <Check className="h-3 w-3 shrink-0 text-success-strong" aria-hidden="true" />
                <span className="truncate text-muted-foreground">{line.text}</span>
              </div>
            );
          }
          return (
            <div key={i} className="mt-0.5 flex items-center gap-1.5 truncate">
              <Sparkles
                className="h-3 w-3 shrink-0 text-[var(--brand-accent)]"
                aria-hidden="true"
              />
              <span className="truncate font-semibold text-foreground/90">{line.text}</span>
            </div>
          );
        })}
      </div>

      {/* Capability chips row */}
      <div className="absolute inset-x-3 bottom-2 flex items-center gap-1.5">
        {TAGS.map((tag) =>
          tag.active ? (
            <Badge key={tag.label} variant="blue" className="h-5 px-1.5 font-mono text-[10px]">
              {tag.label}
            </Badge>
          ) : (
            <Badge
              key={tag.label}
              variant="outline"
              className="h-5 border-foreground/10 px-1.5 font-mono text-[10px] text-foreground/50"
            >
              {tag.label}
            </Badge>
          ),
        )}
      </div>
    </div>
  );
}
