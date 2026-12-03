"use client";

import { Check, TerminalWindow } from "@nebutra/icons";
import { Badge } from "@nebutra/ui/primitives";
import type { SubpackageGlyphProps } from "./types";

const LINES: ReadonlyArray<{ kind: "cmd" | "ok"; text: string }> = [
  { kind: "cmd", text: "$ npx nebutra doctor --json" },
  { kind: "ok", text: "workspace & env checks passed" },
  { kind: "cmd", text: "$ npx nebutra studio pull --latest" },
  { kind: "ok", text: "preset tokens synced" },
  { kind: "cmd", text: "$ npx nebutra ui validate" },
];

export function CliGlyph(_props: SubpackageGlyphProps) {
  return (
    <div
      style={{ height: 160 }}
      className="relative w-full overflow-hidden dark rounded-[var(--radius-lg)] bg-[oklch(0.16_0.012_250)] text-foreground"
    >
      <div className="flex items-center justify-between border-b border-foreground/5 px-3 py-1.5">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <TerminalWindow className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono text-[10px]">nebutra cli</span>
        </div>
        <Badge
          variant="outline"
          className="h-5 border-foreground/10 px-1.5 font-mono text-[10px] tabular-nums text-foreground/60"
        >
          nebutra@0.7.0
        </Badge>
      </div>

      {/* Session body */}
      <div className="flex flex-col gap-0.5 px-3 py-2 font-mono text-[11px] leading-[1.38]">
        {LINES.map((line, i) =>
          line.kind === "cmd" ? (
            <div key={i} className="truncate text-foreground/90">
              {line.text}
            </div>
          ) : (
            <div key={i} className="flex items-center gap-1.5 truncate">
              <Check className="h-3 w-3 shrink-0 text-success-strong" aria-hidden="true" />
              <span className="truncate text-muted-foreground">{line.text}</span>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
