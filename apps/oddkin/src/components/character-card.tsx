"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { type Character, typeOf, work } from "@/lib/catalog";
import { characterImage, useIp, workImage } from "@/lib/ip";

/** Face-down card that flips to reveal a same-type character (step 3). */
export function CharacterCard({ c, index }: { c: Character; index: number }) {
  const ip = useIp();
  const [open, setOpen] = useState(false);
  const img = characterImage(ip, c.id) ?? workImage(ip, c.work);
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
        <div className="absolute inset-0 grid place-items-center rounded-[6px] bg-[#f5f5f5] [backface-visibility:hidden]">
          <span className="text-[28px] font-bold text-[#ccc]">?</span>
        </div>
        <div className="absolute inset-0 overflow-hidden rounded-[6px] [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <img src={img} alt="" className="absolute inset-0 size-full object-cover" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0" />
          <span className="absolute bottom-1.5 left-2 right-2 text-left">
            <span className="block text-[14px] font-semibold leading-tight text-white">{c.name}</span>
            <span className="text-[11px] text-white/75">{w?.title.replace(/（.*）/, "")} · {c.mbti ? typeOf(c) : `${typeOf(c)}?`}</span>
          </span>
        </div>
      </motion.div>
    </motion.button>
  );
}
