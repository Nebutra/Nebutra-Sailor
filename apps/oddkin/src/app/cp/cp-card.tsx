"use client";

import { Chip } from "@heroui/react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { CardActions } from "@/components/card-actions";
import { Oddo } from "@/components/oddo";
import { cpMatches, work } from "@/lib/catalog";
import { decodeWorks, formFor, isMbti, isScene, SCENES } from "@/lib/flow";
import { RELATION_LABEL, TOUGH_RELATION_NOTE } from "@/lib/socionics";

const RELATION_NAME: Record<string, string> = {
  lovers: "恋人", ambiguous: "暧昧", besties: "闺蜜", soulmates: "知己", family: "家人", mentor: "师徒",
  master_servant: "主从", partners: "搭档", rivals: "对手", nemesis: "宿敌", frenemies: "亦敌亦友", childhood: "青梅竹马", betrayal: "反目",
};

export function CpCard() {
  const p = useSearchParams();
  const a = p.get("a");
  const b = p.get("b");
  const rawScene = p.get("s");
  const scene = isScene(rawScene) ? rawScene : "friend";
  const favs = [...decodeWorks(p.get("aw")), ...decodeWorks(p.get("bw"))];
  const cardRef = useRef<HTMLDivElement>(null);

  if (!isMbti(a) || !isMbti(b)) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <Link href="/" className="underline">链接不完整，重新开始</Link>
      </main>
    );
  }
  const { relation, matches } = cpMatches(a, b, scene, favs, 3);
  const label = RELATION_LABEL[relation];
  const top = matches[0];

  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col gap-5 px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))]">
      <motion.div
        ref={cardRef}
        initial={{ scale: 0.9, opacity: 0, rotate: 2 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
        className="oddkin-foil rounded-[30px] p-[3px] shadow-[0_30px_60px_-30px_rgb(120_80_40/0.6)]"
      >
        <div className="flex flex-col items-center rounded-[27px] bg-[color:oklch(0.99_0.006_75)] px-5 pb-6 pt-5 text-center">
          <div className="flex w-full items-center justify-between text-xs text-[color:var(--muted)]">
            <span className="font-display text-base text-ink">奇偶</span>
            <span>{SCENES.find((s) => s.id === scene)?.label} · 双方完成</span>
          </div>
          <div className="relative mt-1 flex items-end justify-center">
            <div className="oddkin-glow absolute inset-0 scale-125" aria-hidden />
            <Oddo form={formFor(a)} size={160} priority className="relative -mr-7" />
            <Oddo form={formFor(b)} size={160} flip priority className="relative" />
          </div>
          <div className="flex items-center gap-2 font-display text-2xl tracking-wider">
            <span className="text-you">{a}</span>
            <span className="text-base text-[color:var(--muted)]">×</span>
            <span className="text-them">{b}</span>
          </div>
          <h1 className="mt-2 font-display text-[44px] leading-none">{label.name}</h1>
          <p className="mt-2 text-[15px]">{label.line}</p>

          {top && (
            <div className="mt-5 w-full rounded-3xl bg-white p-4 shadow-[0_10px_24px_-18px_rgb(120_80_40/0.6)]">
              <p className="text-xs text-[color:var(--muted)]">你们最像</p>
              <p className="mt-1 font-display text-[28px] leading-tight">
                <span className="text-you">{top.asA.name}</span>
                <span className="mx-1.5 text-lg text-[color:var(--muted)]">&</span>
                <span className="text-them">{top.asB.name}</span>
              </p>
              <p className="mt-1 text-xs text-[color:var(--muted)]">
                《{work(top.pair.work)?.title.replace(/（.*）/, "")}》 · {top.pair.relation.map((r) => RELATION_NAME[r] ?? r).join(" / ")}
              </p>
              {top.pair.note && <p className="mt-2 text-[13px] leading-relaxed">{top.pair.note}</p>}
            </div>
          )}
          <p className="mt-4 text-[10px] leading-relaxed text-[color:var(--muted)]">
            「哪对」基于社会人格学类型间关系理论与角色 AI 初判，属于娱乐内容，不能预测你们关系的好坏
          </p>
        </div>
      </motion.div>

      {label.tough && <p className="rounded-2xl bg-white px-4 py-3 text-[13px] leading-relaxed">{TOUGH_RELATION_NOTE}</p>}

      {matches.length > 1 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">也很像</h2>
          {matches.slice(1).map((m) => (
            <div key={`${m.pair.a}${m.pair.b}`} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3">
              <span className="text-[15px] font-medium">{m.asA.name} & {m.asB.name}</span>
              <Chip size="sm" variant="soft">{work(m.pair.work)?.title.replace(/（.*）/, "")}</Chip>
            </div>
          ))}
        </section>
      )}

      <div className="mt-auto">
        <CardActions
          cardRef={cardRef}
          fileName={`oddkin-${a}-${b}`}
          sharePath={`/cp?${p.toString()}`}
          shareText={`我们是「${label.name}」${top ? `，像${top.asA.name}和${top.asB.name}` : ""}：`}
          shareLabel="发给 TA"
        />
      </div>
    </main>
  );
}
