"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { CardActions } from "@/components/card-actions";
import { Oddo } from "@/components/oddo";
import { sameType, work } from "@/lib/catalog";
import { decodeWorks, encodeWorks, formFor, isMbti, isScene } from "@/lib/flow";

export function IdentityCard() {
  const params = useSearchParams();
  const t = params.get("t");
  const works = decodeWorks(params.get("w"));
  const rawScene = params.get("s");
  const scene = isScene(rawScene) ? rawScene : "friend";
  const cardRef = useRef<HTMLDivElement>(null);

  if (!isMbti(t)) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <Link href="/" className="underline">这张卡的链接不完整，重新开始</Link>
      </main>
    );
  }
  const twins = sameType(t, works, 3);
  const invite = `/join?from=${t}~${encodeWorks(works)}&s=${scene}`;

  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col gap-5 px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))]">
      <motion.div
        ref={cardRef}
        initial={{ y: 30, opacity: 0, rotate: -2 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
        className="oddkin-foil rounded-[30px] p-[3px] shadow-[0_30px_60px_-30px_rgb(120_80_40/0.6)]"
      >
        <div className="flex flex-col items-center rounded-[27px] bg-[color:oklch(0.99_0.006_75)] px-5 pb-6 pt-5">
          <div className="flex w-full items-center justify-between text-xs text-[color:var(--muted)]">
            <span className="font-display text-base text-ink">奇偶</span>
            <span>我的偶朵</span>
          </div>
          <div className="relative mt-2">
            <div className="oddkin-glow absolute inset-0 scale-110" aria-hidden />
            <Oddo form={formFor(t)} size={220} priority className="relative" />
          </div>
          <p className="font-display text-[56px] leading-none tracking-wider">{t}</p>
          {works.length > 0 && (
            <p className="mt-2 text-xs text-[color:var(--muted)]">本命 · {works.map((w) => work(w)?.title.replace(/（.*）/, "")).join(" / ")}</p>
          )}
          {twins.length > 0 && (
            <div className="mt-5 w-full">
              <p className="mb-2 text-center text-xs text-[color:var(--muted)]">和我同频的角色</p>
              <div className="grid grid-cols-3 gap-2">
                {twins.map((c) => (
                  <div key={c.id} className="rounded-2xl bg-white px-2 py-3 text-center shadow-[0_8px_18px_-14px_rgb(120_80_40/0.5)]">
                    <p className="font-display text-[17px] leading-tight">{c.name}</p>
                    <p className="mt-1 truncate text-[10px] text-[color:var(--muted)]">{work(c.work)?.title.replace(/（.*）/, "")}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="mt-5 text-[10px] text-[color:var(--muted)]">类型由你自报 · 角色类型为 AI 初判与社区投票 · 仅供娱乐</p>
        </div>
      </motion.div>

      <div className="mt-auto flex flex-col gap-3">
        <p className="text-center text-sm">一个人是奇。叫上 TA，看看你们是哪对。</p>
        <CardActions cardRef={cardRef} fileName={`oddkin-${t}`} sharePath={invite} shareText={`我是 ${t}，来看看我们是哪对：`} shareLabel="邀请 TA" />
      </div>
    </main>
  );
}
