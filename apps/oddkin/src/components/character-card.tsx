"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { CharacterTile } from "@/components/character-tile";
import { type Character, work } from "@/lib/catalog";

/** Face-down card that flips to reveal a same-type character (step 3). */
export function CharacterCard({ c, index }: { c: Character; index: number }) {
  const [open, setOpen] = useState(false);
  const w = work(c.work);
  return (
    <motion.button
      type="button"
      onClick={() => setOpen(true)}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index }}
      className="relative aspect-[3/4] w-full [perspective:800px]"
      aria-label={open ? `${c.name}，${w?.title}` : "翻开"}
    >
      <motion.div className="absolute inset-0 [transform-style:preserve-3d]" animate={{ rotateY: open ? 180 : 0 }} transition={{ type: "spring", stiffness: 200, damping: 22 }}>
        <div className="absolute inset-0 grid place-items-center rounded-[4px] bg-[#f5f5f5] [backface-visibility:hidden]">
          <span className="text-[28px] font-bold text-[#ccc]">?</span>
        </div>
        <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <CharacterTile c={c} caption rounded="rounded-[4px]" className="size-full" />
        </div>
      </motion.div>
    </motion.button>
  );
}
