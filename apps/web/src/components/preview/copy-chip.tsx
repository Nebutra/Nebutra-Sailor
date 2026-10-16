"use client";

import { Check, Copy } from "@nebutra/icons";
import { Button } from "@nebutra/ui/primitives";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

/** A value to paste somewhere else — an env name or a command — copied on click. */
export function CopyChip({ value, prompt = false }: { value: string; prompt?: boolean }) {
  const t = useTranslations("preview");
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="tiny"
      className="max-w-full font-mono"
      aria-label={t("copyValue", { value })}
      onClick={() => void copy()}
      suffix={copied ? <Check className="text-success-strong" /> : <Copy />}
    >
      {prompt ? <span className="text-muted-foreground">$</span> : null}
      <span className="truncate">{value}</span>
    </Button>
  );
}
