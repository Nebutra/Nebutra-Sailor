"use client";

/**
 * ⌘K over everything the site can reach.
 *
 * The sidebar became the right answer at forty entries and the wrong one at two
 * hundred: it shows you the whole system, which is the point, but finding one
 * named thing in it now means scanning a column that is taller than the screen.
 * Search is the other half of that — the sidebar is for orientation, this is for
 * arrival.
 *
 * The index is the navigation tree plus the showcase, handed in from the server.
 * Nothing is listed here that is not already reachable, and nothing reachable is
 * missing, because both come from the same call the sidebar renders.
 */

import { MagnifyingGlass } from "@nebutra/icons";
import { Dialog, DialogContent, DialogTitle, Input, Kbd } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { type CommandEntry, rank } from "@/lib/command-rank";

export type { CommandEntry };

const MAX_RESULTS = 12;

export function CommandPalette({ entries }: { entries: CommandEntry[] }) {
  const router = useRouter();
  const { t } = useDesignLocale();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const results = React.useMemo(() => {
    if (!query.trim()) return entries.slice(0, MAX_RESULTS);
    return entries
      .map((entry) => ({ entry, rank: rank(entry, query.trim()) }))
      .filter((row) => row.rank >= 0)
      .sort((a, b) => b.rank - a.rank)
      .slice(0, MAX_RESULTS)
      .map((row) => row.entry);
  }, [entries, query]);

  const handleOpenChange = React.useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setQuery("");
      setActive(0);
    }
  }, []);

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => {
          const next = !prev;
          if (next) {
            setQuery("");
            setActive(0);
          }
          return next;
        });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  React.useEffect(() => {
    if (open) {
      // Ensure input receives focus when the dialog mounts.
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  function go(entry: CommandEntry | undefined) {
    if (!entry) return;
    setOpen(false);
    if (!entry.external) router.push(entry.href);
    else if (/^https?:\/\//.test(entry.href)) window.open(entry.href, "_blank", "noopener");
    else window.location.assign(entry.href);
  }

  return (
    <>
      <button
        aria-keyshortcuts="Meta+K Control+K"
        aria-label={t("Search the design system", "搜索设计系统")}
        className="flex h-9 items-center gap-2 rounded-[min(var(--radius-lg),0.5rem)] text-muted-foreground transition-[background-color,border-color,color,transform,scale] duration-micro ease-out hover:text-foreground active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 max-lg:w-8 max-lg:justify-center max-lg:hover:bg-muted lg:w-full lg:border lg:border-transparent lg:bg-muted/50 lg:pe-1.5 lg:ps-2.5 lg:hover:border-hairline/30 lg:hover:bg-card"
        onClick={() => handleOpenChange(true)}
        type="button"
      >
        <MagnifyingGlass aria-hidden className="size-4 shrink-0" />
        <span className="hidden min-w-0 flex-1 truncate whitespace-nowrap text-start text-ui lg:inline">
          {t("Search documentation…", "搜索文档与组件…")}
        </span>
        <Kbd
          className="hidden shrink-0 border-hairline/20 bg-background/70 text-2xs lg:inline-flex"
          meta
          small
        >
          K
        </Kbd>
      </button>

      <Dialog onOpenChange={handleOpenChange} open={open}>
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
              placeholder={t(
                "Search tokens, components, patterns…",
                "搜索设计令牌、组件、设计模式…",
              )}
              ref={inputRef}
              tone="bare"
              value={query}
            />
          </div>

          <div className="max-h-[52vh] overflow-y-auto p-1.5">
            {results.length === 0 ? (
              <p className="px-3 py-6 text-center text-muted-foreground text-ui">
                {t(`Nothing matches “${query}”.`, `未找到匹配“${query}”的结果。`)}
              </p>
            ) : (
              results.map((entry, index) => (
                <button
                  className={cn(
                    "flex w-full items-baseline justify-between gap-4 rounded-[var(--radius-md)] px-3 py-2 text-start transition-none",
                    index === active ? "bg-muted text-foreground" : "text-muted-foreground",
                  )}
                  key={`${entry.group}/${entry.label}`}
                  onClick={() => go(entry)}
                  onMouseEnter={() => setActive(index)}
                  type="button"
                >
                  <span className="text-sm">{entry.label}</span>
                  <span className="shrink-0 text-muted-foreground text-xs">{entry.group}</span>
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
