"use client";

/**
 * Physics bubble picker (the Spotify onboarding pattern): bubbles pack under a
 * gentle pull to the centre, picked ones grow and push neighbours aside, related
 * ones swell, and everything can be dragged. Product-agnostic — it knows ids,
 * labels and images, nothing else.
 */
import { useDrag } from "@use-gesture/react";
import { forceCollide, forceManyBody, forceSimulation, forceX, forceY, type Simulation, type SimulationNodeDatum } from "d3-force";
import { motion } from "motion/react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { prefersReducedMotion, spring } from "./motion";

export interface BubbleItem {
  id: string;
  label: string;
  image?: string;
  /** Relative size, 1 = default. */
  weight?: number;
}

export interface BubblePickerProps {
  items: BubbleItem[];
  selected: string[];
  onChange: (ids: string[]) => void;
  max?: number;
  /** Ids that should swell when `id` is picked (e.g. similar works). */
  related?: (id: string) => string[];
  height?: number;
  /** Base bubble diameter in px at weight 1. */
  size?: number;
  className?: string;
  renderBadge?: (item: BubbleItem) => ReactNode;
}

interface Node extends SimulationNodeDatum {
  id: string;
  r: number;
}

const SCALE_PICKED = 1.38;
const SCALE_RELATED = 1.14;

export function BubblePicker({
  items,
  selected,
  onChange,
  max = 3,
  related,
  height = 560,
  size = 112,
  className,
  renderBadge,
}: BubblePickerProps) {
  const box = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLElement>());
  const sim = useRef<Simulation<Node, undefined> | null>(null);
  const [width, setWidth] = useState(0);

  const relatedSet = useMemo(() => new Set(selected.flatMap((id) => related?.(id) ?? [])), [selected, related]);
  const radius = (it: BubbleItem) =>
    ((it.weight ?? 1) * size * (selected.includes(it.id) ? SCALE_PICKED : relatedSet.has(it.id) ? SCALE_RELATED : 1)) / 2;

  // Measure the container.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e?.contentRect.width ?? 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build the simulation once per item set / width.
  useEffect(() => {
    if (!width) return;
    const nodes: Node[] = items.map((it, i) => ({
      id: it.id,
      r: radius(it),
      x: width / 2 + Math.cos(i * 2.4) * (40 + i * 9),
      y: height / 2 + Math.sin(i * 2.4) * (40 + i * 9),
    }));
    const s = forceSimulation(nodes)
      .force("x", forceX<Node>(width / 2).strength(0.06))
      .force("y", forceY<Node>(height / 2).strength(0.09))
      .force("charge", forceManyBody<Node>().strength(-12))
      .force("collide", forceCollide<Node>((n) => n.r + 4).strength(1).iterations(3))
      .alphaDecay(0.035);
    const paint = () => {
      for (const n of nodes) {
        const el = els.current.get(n.id);
        if (!el) continue;
        const x = Math.max(n.r, Math.min(width - n.r, n.x ?? 0));
        const y = Math.max(n.r, Math.min(height - n.r, n.y ?? 0));
        n.x = x;
        n.y = y;
        el.style.transform = `translate3d(${x - n.r}px, ${y - n.r}px, 0)`;
      }
    };
    if (prefersReducedMotion()) {
      s.stop();
      s.tick(300);
      paint();
    } else {
      s.on("tick", paint);
    }
    sim.current = s;
    return () => {
      s.stop();
    };
    // radius is derived from selection; selection changes are handled below without rebuilding.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, width, height, size]);

  // Selection changed: update radii and let the pack resettle.
  useEffect(() => {
    const s = sim.current;
    if (!s) return;
    for (const n of s.nodes()) {
      const it = items.find((i) => i.id === n.id);
      if (it) n.r = radius(it);
    }
    s.force("collide", forceCollide<Node>((n) => n.r + 4).strength(1).iterations(3));
    if (prefersReducedMotion()) {
      s.tick(120);
      s.on("tick")?.call(s);
    } else {
      s.alpha(0.6).restart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, relatedSet]);

  const bind = useDrag(
    ({ args: [id], active, xy: [px, py], tap }) => {
      const s = sim.current;
      const rect = box.current?.getBoundingClientRect();
      const n = s?.nodes().find((d) => d.id === id);
      if (!s || !rect || !n) return;
      if (tap) {
        toggle(id as string);
        return;
      }
      if (active) {
        n.fx = px - rect.left;
        n.fy = py - rect.top;
        s.alphaTarget(0.3).restart();
      } else {
        n.fx = null;
        n.fy = null;
        s.alphaTarget(0);
      }
    },
    { filterTaps: true, pointer: { touch: true } },
  );

  function toggle(id: string) {
    if (selected.includes(id)) onChange(selected.filter((x) => x !== id));
    else if (selected.length < max) onChange([...selected, id]);
  }

  return (
    <div ref={box} className={className} style={{ position: "relative", height, touchAction: "pan-y" }}>
      {items.map((it) => {
        const on = selected.includes(it.id);
        const d = radius(it) * 2;
        return (
          <motion.div
            key={it.id}
            ref={(el: HTMLDivElement | null) => {
              if (el) els.current.set(it.id, el);
              else els.current.delete(it.id);
            }}
            initial={false}
            animate={{ width: d, height: d }}
            transition={spring.card}
            style={{ position: "absolute", left: 0, top: 0 }}
          >
            {/* Gesture handlers live on a plain button: Motion's own drag props would collide with use-gesture's. */}
            <button
              type="button"
              {...bind(it.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggle(it.id);
                }
              }}
              aria-pressed={on}
              aria-label={it.label}
              data-picked={on || undefined}
              data-related={(!on && relatedSet.has(it.id)) || undefined}
              className="consumer-bubble"
              style={{ width: "100%", height: "100%", touchAction: "none" }}
            >
              {it.image && <img src={it.image} alt="" draggable={false} className="consumer-bubble__img" />}
              <span className="consumer-bubble__label">{it.label}</span>
              {on && renderBadge?.(it)}
            </button>
          </motion.div>
        );
      })}
    </div>
  );
}
