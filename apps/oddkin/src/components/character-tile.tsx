"use client";

import { type Character, typeOf, work } from "@/lib/catalog";
import { characterImage, useIp } from "@/lib/ip";

/** Warm hues only (coral, peach, apricot, honey, rose), so every tile sits in the accent's family. */
const HUES = [8, 18, 26, 34, 42, 350, 336];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const shortTitle = (title: string | undefined) => (title ?? "").replace(/（.*）/, "").replace(/^崩坏：/, "");
export const typeLabel = (c: Character) => {
  const t = typeOf(c);
  return t ? (c.mbti ? t : `${t}?`) : "";
};

/**
 * A character at 3:4: the official art when we have it, otherwise a typographic tile
 * (deterministic warm gradient, the name large, work + type small). Never another work's poster.
 * `caption` overlays name + work on real art; the typographic tile always carries them itself.
 */
export function CharacterTile({ c, caption = false, className = "", rounded = "rounded-[4px]", aspect = "aspect-[3/4]" }: { c: Character; caption?: boolean; className?: string; rounded?: string; aspect?: string }) {
  const ip = useIp();
  const src = characterImage(ip, c.id);
  const meta = [shortTitle(work(c.work)?.title), typeLabel(c)].filter(Boolean).join(" · ");

  if (src) {
    return (
      <div className={`@container relative ${aspect} overflow-hidden bg-[#f5f5f5] ${rounded} ${className}`}>
        <img src={src} alt={c.name} loading="lazy" className="absolute inset-0 size-full object-cover" />
        {caption && (
          <>
            <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/65 to-black/0" />
            <span className="absolute inset-x-0 bottom-0 p-[7cqw] text-left">
              <span className="block truncate font-semibold leading-tight text-white" style={{ fontSize: "max(12px, 11cqw)" }}>{c.name}</span>
              <span className="block truncate text-white/80" style={{ fontSize: "max(10px, 7.5cqw)" }}>{meta}</span>
            </span>
          </>
        )}
      </div>
    );
  }

  const h = HUES[hash(c.id) % HUES.length]!;
  const nameSize = Math.min(24, 86 / Math.max(2, c.name.length));
  return (
    <div
      role="img"
      aria-label={`${c.name}${meta ? `，${meta}` : ""}`}
      className={`@container relative ${aspect} overflow-hidden ${rounded} ${className}`}
      style={{ background: `linear-gradient(165deg, hsl(${h} 90% 96%) 0%, hsl(${(h + 14) % 360} 85% 88%) 100%)`, color: `hsl(${h} 45% 24%)` }}
    >
      <span aria-hidden className="pointer-events-none absolute -bottom-[14cqw] -right-[10cqw] select-none font-bold leading-none" style={{ fontSize: "92cqw", color: `hsl(${h} 70% 50% / 0.10)` }}>
        {c.name.slice(0, 1)}
      </span>
      <span className="absolute inset-x-0 bottom-0 p-[8cqw] text-left">
        <span className="block font-bold leading-[1.1] tracking-tight" style={{ fontSize: `max(15px, ${nameSize}cqw)` }}>{c.name}</span>
        <span className="mt-[3cqw] block truncate opacity-70" style={{ fontSize: "max(10px, 7.5cqw)" }}>{meta}</span>
      </span>
    </div>
  );
}
