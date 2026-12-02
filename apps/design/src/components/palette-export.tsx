"use client";

import { Check, Copy } from "@nebutra/icons";
import { Button, ToggleGroup, ToggleGroupItem } from "@nebutra/ui/primitives";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { type Palette, toCssVariables, toDtcg } from "@/lib/color";
import { useCopy } from "@/lib/use-copy";

type Format = "css" | "dtcg";

const FORMATS: readonly { id: Format; label: string; labelZh: string; file: string }[] = [
  { id: "css", label: "CSS variables", labelZh: "CSS 变量", file: "palette.css" },
  { id: "dtcg", label: "DTCG JSON", labelZh: "DTCG 令牌 JSON", file: "palette.tokens.json" },
];

/** The palette as a file a repo can take: custom properties, or a DTCG token tree. */
export function PaletteExport({ palette, name }: { palette: Palette; name: string }) {
  const { isZh, t } = useDesignLocale();
  const [format, setFormat] = React.useState<Format>("css");
  const { copied, copy } = useCopy();

  const text = format === "css" ? toCssVariables(palette, name) : toDtcg(palette, name);
  const active = FORMATS.find((entry) => entry.id === format);

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-hairline bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-hairline border-b bg-muted/20 px-3.5 py-2.5">
        <ToggleGroup
          aria-label={t("Export format", "导出格式")}
          onValueChange={(value) => {
            if (typeof value === "string" && (value === "css" || value === "dtcg")) {
              setFormat(value);
            }
          }}
          size="sm"
          type="single"
          value={format}
        >
          {FORMATS.map((entry) => (
            <ToggleGroupItem className="shrink-0 whitespace-nowrap" key={entry.id} value={entry.id}>
              {isZh ? entry.labelZh : entry.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex items-center gap-3">
          <span className="hidden font-mono text-muted-foreground text-xs sm:inline">
            {active?.file}
          </span>
          <Button
            className="shrink-0 whitespace-nowrap"
            onClick={() => void copy(text, format)}
            size="sm"
            type="button"
            variant="outline"
          >
            {copied === format ? <Check size={14} /> : <Copy size={14} />}
            {copied === format ? t("Copied", "已复制") : t("Copy", "复制代码")}
          </Button>
        </div>
      </div>
      <pre className="m-0 max-h-96 overflow-auto p-4 font-mono text-foreground text-xs leading-relaxed">
        <code>{text}</code>
      </pre>
    </div>
  );
}
