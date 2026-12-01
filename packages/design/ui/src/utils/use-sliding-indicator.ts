"use client";

import * as React from "react";

export interface SlidingIndicatorState {
  left: number;
  top: number;
  width: number;
  height: number;
  /** True once a non-zero active element box has been measured in a real browser layout. */
  ready: boolean;
  /** False on initial paint so the pill never flies in from (0, 0); true on subsequent changes. */
  animated: boolean;
}

const INITIAL_STATE: SlidingIndicatorState = {
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  ready: false,
  animated: false,
};

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/**
 * Measures the active child inside a segmented control / pill track and returns
 * GPU-friendly coordinates (`translate3d(left, top, 0)` + `width`/`height`).
 *
 * SSR & jsdom safe: when `offsetWidth === 0` (server render or headless unit test),
 * `ready` stays `false` so individual items keep their CSS `data-[state=on]` fill
 * with zero visual flash or broken assertions. Once measured in a browser, `ready`
 * flips to `true` without transition on frame 0, then enables smooth gliding for
 * every subsequent selection or resize.
 */
export function useSlidingIndicator<T extends HTMLElement>(
  containerRef: React.RefObject<T | null>,
  activeSelector: string,
  deps: React.DependencyList,
): SlidingIndicatorState {
  const [state, setState] = React.useState<SlidingIndicatorState>(INITIAL_STATE);
  const hasMeasuredRef = React.useRef(false);
  const rafRef = React.useRef<number | null>(null);

  const measure = React.useCallback(
    (animateChange: boolean) => {
      const container = containerRef.current;
      if (!container) return;

      const active = container.querySelector<HTMLElement>(activeSelector);
      if (!active) {
        setState((prev) => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }

      const width = active.offsetWidth;
      const height = active.offsetHeight;
      if (width <= 0 || height <= 0) {
        return;
      }

      const left = active.offsetLeft;
      const top = active.offsetTop;
      const isFirst = !hasMeasuredRef.current;
      hasMeasuredRef.current = true;

      setState((prev) => {
        const shouldAnimate = !isFirst && animateChange;
        if (
          prev.ready &&
          prev.left === left &&
          prev.top === top &&
          prev.width === width &&
          prev.height === height &&
          prev.animated === shouldAnimate
        ) {
          return prev;
        }
        return {
          left,
          top,
          width,
          height,
          ready: true,
          animated: shouldAnimate,
        };
      });

      if (isFirst && typeof window !== "undefined") {
        if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
        rafRef.current = window.requestAnimationFrame(() => {
          setState((prev) => (prev.ready && !prev.animated ? { ...prev, animated: true } : prev));
        });
      }
    },
    [activeSelector, containerRef],
  );

  useIsomorphicLayoutEffect(() => {
    measure(true);
    // biome-ignore lint/correctness/useExhaustiveDependencies: caller supplies explicit value/options deps
  }, [measure, ...deps]);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      measure(false);
    });
    observer.observe(container);
    for (const child of Array.from(container.children)) {
      if (
        child instanceof HTMLElement &&
        !("slot" in child.dataset && child.dataset.slot?.endsWith("indicator"))
      ) {
        observer.observe(child);
      }
    }

    return () => {
      observer.disconnect();
      if (rafRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [containerRef, measure]);

  return state;
}
