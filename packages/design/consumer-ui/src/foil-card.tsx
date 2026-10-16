"use client";

/**
 * Collectible card surface: tilts toward the pointer (or the phone's gyro) and
 * shows a holographic sheen that follows the light. CSS-only so it works in
 * every in-app browser; a WebGPU shader can replace the sheen layer later.
 */
import { type ReactNode, useEffect, useRef } from "react";
import { prefersReducedMotion } from "./motion";

export function FoilCard({ children, className, maxTilt = 10 }: { children: ReactNode; className?: string; maxTilt?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const set = (nx: number, ny: number) => {
      el.style.setProperty("--rx", `${(-ny * maxTilt).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(nx * maxTilt).toFixed(2)}deg`);
      el.style.setProperty("--mx", `${((nx + 1) * 50).toFixed(1)}%`);
      el.style.setProperty("--my", `${((ny + 1) * 50).toFixed(1)}%`);
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    };
    const onLeave = () => set(0, 0);
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      set(Math.max(-1, Math.min(1, e.gamma / 30)), Math.max(-1, Math.min(1, (e.beta - 45) / 30)));
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [maxTilt]);

  return (
    <div ref={ref} className={`consumer-foil ${className ?? ""}`}>
      <div className="consumer-foil__body">{children}</div>
      <div className="consumer-foil__sheen" aria-hidden />
    </div>
  );
}
