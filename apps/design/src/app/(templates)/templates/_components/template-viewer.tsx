"use client";

import { ArrowUpRight } from "@nebutra/icons";
import { Button, Slider } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { Segmented } from "@/components/segmented";
import { previewHref, type TemplateVariant } from "@/lib/templates";

const DEVICES = { Desktop: 1280, Tablet: 768, Mobile: 375 } as const;
type Device = keyof typeof DEVICES;
const DEVICE_NAMES = Object.keys(DEVICES) as Device[];

const MIN_WIDTH = 320;
const MAX_WIDTH = 1600;
const STEP = 8;
/** Room the stage keeps around the frame, and for the handle on its edge. */
const GUTTER = 32;

function clampWidth(value: number): number {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)));
}

function deviceFor(width: number): Device | "Custom" {
  return DEVICE_NAMES.find((name) => DEVICES[name] === width) ?? "Custom";
}

/**
 * The template at a width you choose: three device presets, a slider for
 * everything between, and a handle on the frame's edge to drag. A frame wider
 * than the stage is scaled down to fit and says by how much, so a desktop
 * layout is never shown at a width it was not asked for.
 */
export function TemplateViewer({
  slug,
  title,
  variants,
}: {
  slug: string;
  title: string;
  variants: readonly TemplateVariant[] | undefined;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [width, setWidth] = useState<number>(DEVICES.Desktop);
  const [variant, setVariant] = useState(variants?.[0]?.id);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; width: number; scale: number; sign: number } | null>(null);
  const sized = useRef(false);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width: w, height: h } = entry.contentRect;
      setStageSize({ width: w, height: h });
      // A phone opens on the phone preset rather than a desktop shrunk to a stamp.
      if (!sized.current && w > 0) {
        sized.current = true;
        if (w < DEVICES.Tablet) setWidth(DEVICES.Mobile);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const room = Math.max(0, stageSize.width - GUTTER);
  const scale = room > 0 ? Math.min(1, room / width) : 0;
  const frameHeight = scale > 0 ? Math.round(stageSize.height / scale) : 0;
  const device = deviceFor(width);
  const variantLabel = variants?.find((v) => v.id === variant)?.label;
  const src = previewHref(slug, variant);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || scale === 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    drag.current = { x: event.clientX, width, scale, sign: rtl ? -1 : 1 };
    setDragging(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    // The frame is centred, so an edge moved by dx widens it by 2·dx on screen.
    const dx = (event.clientX - start.x) * start.sign;
    const next = start.width + (2 * dx) / start.scale;
    setWidth(clampWidth(Math.round(next / STEP) * STEP));
  };

  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Segmented
          label="Device width"
          onValueChange={(next) => {
            if (next !== "Custom") setWidth(DEVICES[next]);
          }}
          options={DEVICE_NAMES}
          value={device}
        />
        {variants && variants.length > 1 ? (
          <Segmented
            label="Variant"
            onValueChange={(label) => setVariant(variants.find((v) => v.label === label)?.id)}
            options={variants.map((v) => v.label)}
            value={variantLabel ?? ""}
          />
        ) : null}
        <Slider
          label="Width"
          max={MAX_WIDTH}
          min={MIN_WIDTH}
          onValueChange={(value: number) => setWidth(clampWidth(value))}
          showValue
          step={STEP}
          unit="px"
          value={width}
          wrapperClassName="min-w-48 flex-1 basis-48 sm:max-w-72"
        />
        <Button asChild className="ms-auto" size="sm" variant="outline">
          <a href={src} rel="noopener" target="_blank">
            Open in new tab
            <ArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" />
          </a>
        </Button>
      </div>

      <div
        className="relative h-[min(80svh,56rem)] min-h-96 overflow-hidden rounded-lg border border-hairline bg-muted/40"
        ref={stage}
      >
        {scale > 0 ? (
          <div className="relative mx-auto h-full" style={{ width: Math.round(width * scale) }}>
            <div
              className="absolute start-0 top-0 origin-top-left overflow-hidden bg-background shadow-sm ring-1 ring-border rtl:origin-top-right"
              style={{ width, height: frameHeight, transform: `scale(${scale})` }}
            >
              <iframe
                className={cn(
                  "size-full border-0 bg-background",
                  dragging && "pointer-events-none",
                )}
                key={src}
                src={src}
                title={`${title}${variantLabel ? `, ${variantLabel}` : ""} template at ${width}px`}
              />
            </div>
            {/* Pointer-only: the Width slider is the keyboard and screen-reader path. */}
            <div
              aria-hidden="true"
              className="group absolute inset-y-0 -end-4 flex w-4 cursor-ew-resize touch-none items-center justify-center"
              onLostPointerCapture={endDrag}
              onPointerCancel={endDrag}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
            >
              <span
                className={cn(
                  "h-10 w-1 rounded-full bg-neutral-7 transition-colors duration-micro group-hover:bg-neutral-9",
                  dragging && "bg-neutral-10",
                )}
              />
            </div>
          </div>
        ) : null}
      </div>

      <p className="text-muted-foreground text-xs tabular-nums">
        {width} × {frameHeight || "—"} px
        {scale > 0 && scale < 1 ? `, shown at ${Math.round(scale * 100)}% to fit` : ""}
      </p>
    </div>
  );
}
