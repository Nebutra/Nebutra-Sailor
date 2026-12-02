"use client";

import { MagnifyingGlass } from "@nebutra/icons";
import { Button, Dialog, DialogContent, DialogTitle, Input } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { type CommandEntry, rank } from "@/lib/command-rank";

const MAX_RESULTS = 12;

export default function CommandPaletteDialog({
  open,
  onOpenChange,
  entries,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  entries: CommandEntry[];
}) {
  const router = useRouter();
  const { isZh, t } = useDesignLocale();
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = React.useMemo(() => {
    if (!query.trim()) return entries.slice(0, MAX_RESULTS);
    return entries
      .map((entry) => ({ entry, rank: rank(entry, query.trim()) }))
      .filter((row) => row.rank >= 0)
      .sort((a, b) => b.rank - a.rank)
      .slice(0, MAX_RESULTS)
      .map((row) => row.entry);
  }, [entries, query]);

  function go(entry: CommandEntry | undefined) {
    if (!entry) return;
    onOpenChange(false);
    if (!entry.external) router.push(entry.href);
    else if (/^https?:\/\//.test(entry.href)) window.open(entry.href, "_blank", "noopener");
    else window.location.assign(entry.href);
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className="top-[12vh] max-w-xl translate-y-0 gap-0 overflow-hidden rounded-[var(--radius-lg)] bg-popover p-0 shadow-ambient-lg ring-1 ring-hairline"
        initialFocus={inputRef}
      >
        <DialogTitle className="sr-only">
          {t("Search the design system", "搜索设计系统")}
        </DialogTitle>
        <div className="flex items-center border-hairline border-b ps-4 pe-10">
          <MagnifyingGlass aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <Input
            aria-label={t("Search tokens, components, patterns", "搜索设计令牌、组件与模式")}
            className="h-12 rounded-none px-2.5 text-base focus-visible:outline-none"
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((value) => Math.min(value + 1, results.length - 1));
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((value) => Math.max(value - 1, 0));
              }
              if (event.key === "Enter") {
                event.preventDefault();
                go(results[active]);
              }
            }}
            onValueChange={(next) => {
              setQuery(next);
              setActive(0);
            }}
            placeholder={t("Search tokens, components, patterns…", "搜索设计令牌、组件、设计模式…")}
            ref={inputRef}
            tone="bare"
            value={query}
          />
        </div>

        <div className="max-h-[52vh] overflow-y-auto p-1.5">
          {entries.length === 0 ? (
            <p className="px-3 py-6 text-center text-muted-foreground text-ui">
              {t("Loading index…", "正在加载搜索索引…")}
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-6 text-center text-muted-foreground text-ui">
              {t(`Nothing matches “${query}”.`, `未找到匹配“${query}”的结果。`)}
            </p>
          ) : (
            results.map((entry, index) => (
              <Button
                className={cn(
                  "flex h-auto w-full items-baseline justify-between gap-4 rounded-[var(--radius-md)] px-3 py-2 font-normal text-start transition-none hover:bg-muted",
                  index === active ? "bg-muted text-foreground" : "text-muted-foreground",
                )}
                key={`${entry.group}/${entry.label}`}
                onClick={() => go(entry)}
                onMouseEnter={() => setActive(index)}
                variant="ghost"
              >
                <span className="text-sm">
                  {isZh && entry.labelZh ? entry.labelZh : entry.label}
                </span>
                <span className="shrink-0 text-muted-foreground text-xs">
                  {isZh && entry.groupZh ? entry.groupZh : entry.group}
                </span>
              </Button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
