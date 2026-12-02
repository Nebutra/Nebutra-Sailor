"use client";

/**
 * Shared plumbing for every motion demo on the site: OS reduced-motion preference,
 * 1x / 0.25x playback speed control, replay trigger, and viewport intersection gate.
 */

import { RefreshClockwise } from "@nebutra/icons";
import { Button, ToggleGroup, ToggleGroupItem } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** The OS-level preference; `false` on the server and until hydration. */
export function usePrefersReducedMotion(): boolean {
  return React.useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

export const SPEEDS = [1, 0.25] as const;
export type Speed = (typeof SPEEDS)[number];

/** The factor durations are multiplied by to play at `speed`. */
export const slowFactor = (speed: Speed): number => 1 / speed;

/** Style that scopes `--slow` to a subtree, which role transitions multiply by. */
export function slowStyle(speed: Speed): React.CSSProperties {
  return { ["--slow" as string]: slowFactor(speed) };
}

/**
 * The one selected value of a `type="single"` ToggleGroup, or `undefined` when
 * the group was deselected.
 */
export function pickOne(value: string | readonly string[]): string | undefined {
  const one = typeof value === "string" ? value : value[0];
  return one === "" ? undefined : one;
}

/** True once the element has been on screen, and stays true. */
export function useSeen<T extends Element>(): [React.RefObject<T | null>, boolean] {
  const ref = React.useRef<T | null>(null);
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    const node = ref.current;
    if (!node || seen) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [seen]);
  return [ref, seen];
}

/**
 * True from two frames after the current `nonce` was set, false before it.
 */
export function usePlayback(nonce: number, enabled: boolean): boolean {
  const [armed, setArmed] = React.useState(-1);
  React.useEffect(() => {
    if (!enabled) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setArmed(nonce));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [nonce, enabled]);
  return armed === nonce;
}

export function SpeedToggle({
  speed,
  onSpeedChange,
}: {
  speed: Speed;
  onSpeedChange: (speed: Speed) => void;
}) {
  const { t } = useDesignLocale();
  return (
    <ToggleGroup
      aria-label={t("Playback speed", "播放倍速")}
      onValueChange={(value) => {
        const next = SPEEDS.find((s) => String(s) === value);
        if (next) onSpeedChange(next);
      }}
      size="sm"
      type="single"
      value={String(speed)}
    >
      {SPEEDS.map((s) => (
        <ToggleGroupItem
          className="shrink-0 whitespace-nowrap tabular-nums"
          key={s}
          value={String(s)}
        >
          {s === 1 ? "1×" : `${s}×`}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function ReplayButton({ onClick, label }: { onClick: () => void; label?: string }) {
  const { t } = useDesignLocale();
  return (
    <Button
      className="shrink-0 whitespace-nowrap"
      onClick={onClick}
      size="sm"
      type="button"
      variant="outline"
    >
      <RefreshClockwise aria-hidden className="size-3.5" />
      {label ?? t("Replay", "重播")}
    </Button>
  );
}

/** The row of controls above a group of demos. */
export function MotionControls({
  speed,
  onSpeedChange,
  onReplay,
  children,
}: {
  speed: Speed;
  onSpeedChange: (speed: Speed) => void;
  onReplay: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SpeedToggle onSpeedChange={onSpeedChange} speed={speed} />
      <ReplayButton onClick={onReplay} />
      {children}
    </div>
  );
}

/** Shown instead of autoplay when the OS asks for reduced motion. */
export function ReducedMotionNotice() {
  const { t } = useDesignLocale();
  const reduced = usePrefersReducedMotion();
  if (!reduced) return null;
  return (
    <p className="m-0 rounded-[var(--radius-md)] border border-hairline bg-muted/40 px-3 py-2 text-muted-foreground text-xs">
      {t(
        "Your system prefers reduced motion, so demos pause autoplay. Press Replay to preview full motion.",
        "系统已启用「减弱动态效果」，演示默认暂停自动播放；点击「重播」可手动预览完整动效。",
      )}
    </p>
  );
}

/** A labelled box the demos play inside. */
export function Stage({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { isZh } = useDesignLocale();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className={cn("text-2xs text-muted-foreground", !isZh && "uppercase tracking-label")}>
        {label}
      </span>
      <div
        className={`relative flex min-h-24 items-center justify-center overflow-hidden rounded-[var(--radius-lg)] border border-hairline bg-muted/30 p-4 ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
