"use client";

import { ArrowLeft, MagnifyingGlass as Search } from "@nebutra/icons";
import { CATALOG, CATALOG_CATEGORIES } from "@nebutra/ui/catalog";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { type CatalogFilter, type FrameState, isFromFrame, type ToFrame } from "./frame-protocol";
import { presetArgument } from "./studio-output";

/**
 * Studio's Components view: the whole @nebutra/ui catalog under the chosen
 * look (ADR 2026-09-27 UI catalog). The catalog renders in a same-origin frame
 * (frame-protocol.ts); this side owns the filter and forwards the look.
 *
 * Dynamically imported by StudioWorkbench only when the Components tab is first
 * opened, keeping the ~50 KB catalog manifest out of Studio's initial bundle.
 */

const count = (filter: CatalogFilter) =>
  filter === "all" ? CATALOG.length : CATALOG.filter((e) => e.category === filter).length;

export function CatalogControls({
  category,
  onCategoryChange,
  query,
  onQueryChange,
  entry,
  onBack,
}: {
  category: CatalogFilter;
  onCategoryChange: (category: CatalogFilter) => void;
  query: string;
  onQueryChange: (query: string) => void;
  entry: string | null;
  onBack: () => void;
}) {
  const t = useTranslations("sailorStudio");
  const filterLabel = (filter: CatalogFilter) =>
    filter === "all"
      ? t("catalog.allComponents")
      : (CATALOG_CATEGORIES.find((c) => c.id === filter)?.title ?? filter);

  if (entry) {
    const title = CATALOG.find((e) => e.id === entry)?.title ?? entry;
    return (
      <div className="flex min-w-0 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="shrink-0 gap-1.5 whitespace-nowrap px-2"
        >
          <ArrowLeft className="size-4" />
          {t("catalog.backToComponents")}
        </Button>
        <span className="min-w-0 truncate font-medium text-foreground text-sm">{title}</span>
      </div>
    );
  }
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Select value={category} onValueChange={(v) => onCategoryChange(v as CatalogFilter)}>
        <SelectTrigger size="small" className="h-8 w-48" aria-label={t("aria.category")}>
          <SelectValue>
            <span className="tabular-nums">
              {filterLabel(category)} · {count(category)}
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {(["all", ...CATALOG_CATEGORIES.map((c) => c.id)] as CatalogFilter[]).map((id) => (
            <SelectItem key={id} value={id}>
              <span className="tabular-nums">
                {filterLabel(id)} · {count(id)}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        aria-label={t("aria.searchComponents")}
        placeholder={t("catalog.searchPlaceholder")}
        size="sm"
        value={query}
        onValueChange={onQueryChange}
        prefix={<Search className="size-4" />}
        className="min-w-0 flex-1 sm:w-56 sm:flex-none"
      />
    </div>
  );
}

export function CatalogFrame({
  state,
  width,
  onOpen,
}: {
  state: FrameState;
  width: number;
  onOpen: (entry: string | null) => void;
}) {
  const t = useTranslations("sailorStudio");
  // Capture the initial look & mode in the URL hash once on mount so the frame
  // paints the right theme before React hydrates, without reloading on updates.
  const pathname = usePathname();
  const [frameSrc] = useState(() => {
    const base = `${pathname.replace(/\/$/, "")}/frame`;
    const hash = new URLSearchParams({
      preset: presetArgument(state.preset),
      mode: state.dark ? "dark" : "light",
    }).toString();
    return `${base}#${hash}`;
  });
  const frameRef = useRef<HTMLIFrameElement>(null);
  const latest = useRef(state);
  latest.current = state;

  const send = useCallback((next: FrameState) => {
    const target = frameRef.current?.contentWindow;
    if (!target) return;
    const message: ToFrame = { type: "studio:state", state: next };
    target.postMessage(message, window.location.origin);
  }, []);

  // The frame announces itself once it can listen; answer with the current state.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== frameRef.current?.contentWindow || !isFromFrame(event.data)) return;
      if (event.data.type === "studio:ready") send(latest.current);
      else onOpen(event.data.entry);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onOpen, send]);

  useEffect(() => {
    send(state);
  }, [send, state]);

  return (
    <iframe
      ref={frameRef}
      title={t("aria.catalogFrame")}
      src={frameSrc}
      data-mode={state.dark ? "dark" : "light"}
      className="mx-auto block h-full min-h-0 w-full rounded-[var(--radius-lg)] border border-border bg-background transition-[max-width] duration-flow ease-out"
      style={{
        maxWidth: `${width}px`,
        colorScheme: state.dark ? "dark" : "light",
      }}
    />
  );
}

/**
 * Keeps the iframe mounted across suite tab switches once opened so returning
 * to All components is instant, while sizing strictly within the available
 * canvas pane so phones and short viewports never clip the iframe.
 */
export function CatalogPane({
  visible,
  state,
  width,
  onCategoryChange,
  onQueryChange,
  onOpen,
}: {
  visible: boolean;
  state: FrameState;
  width: number;
  onCategoryChange: (category: CatalogFilter) => void;
  onQueryChange: (query: string) => void;
  onOpen: (entry: string | null) => void;
}) {
  return (
    <div
      aria-hidden={!visible || undefined}
      className={cn("min-h-0 flex-1 flex-col", visible ? "flex" : "hidden")}
    >
      <div className="shrink-0 border-border/70 border-b px-3 py-2">
        <CatalogControls
          category={state.category}
          onCategoryChange={onCategoryChange}
          query={state.query}
          onQueryChange={onQueryChange}
          entry={state.entry}
          onBack={() => onOpen(null)}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3 sm:p-4">
        <CatalogFrame state={state} width={width} onOpen={onOpen} />
      </div>
    </div>
  );
}
