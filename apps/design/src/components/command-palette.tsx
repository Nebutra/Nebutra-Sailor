"use client";

import { MagnifyingGlass } from "@nebutra/icons";
import { Kbd } from "@nebutra/ui/primitives";
import dynamic from "next/dynamic";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import type { CommandEntry } from "@/lib/command-rank";

export type { CommandEntry };

const LazyPaletteDialog = dynamic(() => import("./command-palette-dialog"), { ssr: false });

let cachedEntries: CommandEntry[] | null = null;
let inflightEntries: Promise<CommandEntry[]> | null = null;

function warmSearchEntries(): Promise<CommandEntry[]> {
  if (cachedEntries) return Promise.resolve(cachedEntries);
  if (!inflightEntries) {
    inflightEntries = fetch("/api/search-index")
      .then((res) => (res.ok ? (res.json() as Promise<CommandEntry[]>) : []))
      .then((list) => {
        cachedEntries = list;
        return list;
      })
      .catch(() => {
        inflightEntries = null;
        return [];
      });
  }
  return inflightEntries;
}

export function CommandPalette({ entries: initialEntries }: { entries?: CommandEntry[] }) {
  const { t } = useDesignLocale();
  const [open, setOpen] = React.useState(false);
  const [mountedOnce, setMountedOnce] = React.useState(false);
  const [entries, setEntries] = React.useState<CommandEntry[]>(
    () => initialEntries ?? cachedEntries ?? [],
  );

  const ensureLoaded = React.useCallback(() => {
    if (initialEntries || cachedEntries) {
      if (cachedEntries && entries.length === 0) setEntries(cachedEntries);
      return;
    }
    void warmSearchEntries().then((loaded) => {
      if (loaded.length > 0) setEntries(loaded);
    });
  }, [entries.length, initialEntries]);

  const openPalette = React.useCallback(() => {
    setMountedOnce(true);
    ensureLoaded();
    setOpen(true);
  }, [ensureLoaded]);

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMountedOnce(true);
        ensureLoaded();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ensureLoaded]);

  return (
    <>
      <button
        aria-keyshortcuts="Meta+K Control+K"
        aria-label={t("Search the design system", "搜索设计系统")}
        className="flex h-9 items-center gap-2 rounded-[min(var(--radius-lg),0.5rem)] text-muted-foreground transition-[background-color,border-color,color,transform,scale] duration-micro ease-out hover:text-foreground active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 max-lg:w-8 max-lg:justify-center max-lg:hover:bg-muted lg:w-full lg:border lg:border-transparent lg:bg-muted/50 lg:pe-1.5 lg:ps-2.5 lg:hover:border-hairline/30 lg:hover:bg-card"
        onClick={openPalette}
        onFocus={ensureLoaded}
        onMouseEnter={ensureLoaded}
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

      {mountedOnce ? (
        <LazyPaletteDialog entries={entries} onOpenChange={setOpen} open={open} />
      ) : null}
    </>
  );
}
