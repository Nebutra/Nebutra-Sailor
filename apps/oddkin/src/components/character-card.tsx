"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { type Character, work } from "@/lib/catalog";

/** A face-down character card that flips on tap (step 3). */
export function CharacterCard({ c, index }: { c: Character; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.button
      type="button"
      onClick={() => setOpen(true)}
      initial={{ y: 40, opacity: 0, rotate: index % 2 ? 3 : -3 }}
      animate={{ y: 0, opacity: 1, rotate: index % 2 ? 1.5 : -1.5 }}
      transition={{ delay: 0.08 * index, type: "spring", stiffness: 260, damping: 22 }}
      className="relative aspect-[3/4] w-full [perspective:900px]"
      aria-label={open ? `${c.name}，${work(c.work)?.title}` : "翻开这张角色牌"}
    >
      <motion.div
        className="absolute inset-0 [transform-style:preserve-3d]"
        animate={{ rotateY: open ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 180, damping: 20 }}
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[22px] bg-ink text-white shadow-[0_18px_30px_-18px_rgb(30_27_38/0.8)] [backface-visibility:hidden]">
          <span className="font-display text-4xl">?</span>
          <span className="text-xs text-white/60">{work(c.work)?.title}</span>
        </div>
        <div className="absolute inset-0 flex flex-col gap-2 overflow-hidden rounded-[22px] bg-white p-3.5 text-left shadow-[0_18px_30px_-18px_rgb(120_80_40/0.5)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <span className="text-[11px] text-[color:var(--muted)]">{work(c.work)?.title}</span>
          <span className="font-display text-[22px] leading-tight">{c.name}</span>
          <span className="w-fit rounded-full bg-[color:oklch(0.95_0.04_50)] px-2 py-0.5 text-[11px] font-semibold text-you">{c.mbti}</span>
          <p className="line-clamp-5 text-[12px] leading-relaxed text-[color:var(--muted)]">{c.summary}</p>
          <span className="mt-auto text-[10px] text-[color:var(--muted)]">AI 初判 · 依据 {c.evidence} 条剧情</span>
        </div>
      </motion.div>
    </motion.button>
  );
}
