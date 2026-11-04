"use client";

import { cn } from "@nebutra/ui/utils";
import { useEffect, useRef, useState } from "react";

/** The size a thumbnail is drawn at before it is scaled down: a laptop screen. */
const FRAME_WIDTH = 1440;
const FRAME_HEIGHT = 900;

/**
 * A live thumbnail: the chrome-less preview in a frame drawn at desktop size
 * and scaled to the card. It is shown, not used: the frame is inert and out of
 * the tab order, and it loads only once the card nears the viewport.
 */
export function TemplateThumb({
  src,
  title,
  className,
}: {
  src: string;
  title: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / FRAME_WIDTH);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={cn("relative aspect-[16/10] w-full overflow-hidden bg-muted/40", className)}
      ref={box}
    >
      <div
        className="absolute start-0 top-0 origin-top-left rtl:origin-top-right"
        inert
        style={{ width: FRAME_WIDTH, height: FRAME_HEIGHT, transform: `scale(${scale})` }}
      >
        {scale > 0 ? (
          <iframe
            className="size-full border-0 bg-background"
            loading="lazy"
            src={src}
            tabIndex={-1}
            title={`${title} template preview`}
          />
        ) : null}
      </div>
    </div>
  );
}
