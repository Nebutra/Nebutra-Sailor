"use client";

import { Check, Copy } from "@nebutra/icons";
import { Button, useCopyToClipboard } from "@nebutra/ui/primitives";
import { useTranslations } from "next-intl";

/** A value to paste somewhere else — an env name or a command — copied on click. */
export function CopyChip({ value, prompt = false }: { value: string; prompt?: boolean }) {
  const t = useTranslations("preview");
  const { copy, copied } = useCopyToClipboard({ showToast: false });

  return (
    <Button
      type="button"
      variant="outline"
      size="tiny"
      className="max-w-full font-mono"
      aria-label={t("copyValue", { value })}
      onClick={() => void copy(value)}
      suffix={copied ? <Check className="text-success-strong" /> : <Copy />}
    >
      {prompt ? <span className="text-muted-foreground">$</span> : null}
      <span className="truncate">{value}</span>
    </Button>
  );
}
