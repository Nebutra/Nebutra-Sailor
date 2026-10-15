"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CharacterCard } from "@/components/character-card";
import { sameType, WORKS } from "@/lib/catalog";
import { encodeWorks, isMbti, isScene, LETTERS } from "@/lib/flow";
import type { MbtiType } from "@/lib/socionics";

const STEPS = ["本命作品", "你的类型", "同频角色"] as const;
const MEDIA_LABEL: Record<string, string> = { game: "游戏", tv_cn: "国剧", anime_jp: "日漫", donghua: "国漫", film: "电影", novel: "小说", tv_west: "美剧" };
const MEDIA_TINT: Record<string, string> = {
  game: "bg-[oklch(0.96_0.03_260)]",
  tv_cn: "bg-[oklch(0.96_0.035_40)]",
  anime_jp: "bg-[oklch(0.965_0.03_330)]",
  donghua: "bg-[oklch(0.965_0.035_90)]",
  film: "bg-[oklch(0.965_0.03_160)]",
};

export function StartFlow() {
  const params = useSearchParams();
  const router = useRouter();
  const rawScene = params.get("s");
  const scene = isScene(rawScene) ? rawScene : "friend";
  // Present when TA invited this person: "<MBTI>~<works>".
  const from = params.get("from");

  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [letters, setLetters] = useState<(string | null)[]>([null, null, null, null]);
  const type = letters.every(Boolean) ? (letters.join("") as MbtiType) : null;
  const twins = useMemo(() => (type ? sameType(type, picked, 3) : []), [type, picked]);

  function toggleWork(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? p : [...p, id]));
  }

  function finish() {
    if (!type || !isMbti(type)) return;
    const mine = `t=${type}&w=${encodeWorks(picked)}&s=${scene}`;
    if (from) {
      const [aType, aWorks] = from.split("~");
      router.push(`/cp?a=${aType}&aw=${aWorks ?? ""}&b=${type}&bw=${encodeWorks(picked)}&s=${scene}`);
      return;
    }
    router.push(`/me?${mine}`);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(14px,env(safe-area-inset-top))]">
      <header className="flex items-center gap-3">
        <button type="button" aria-label="上一步" onClick={() => (step === 0 ? router.back() : setStep(step - 1))} className="grid size-10 place-items-center rounded-full bg-white text-lg shadow-sm">
          ←
        </button>
        <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step + 1}>
          {STEPS.map((s, i) => (
            <motion.span key={s} className="h-1.5 flex-1 rounded-full" animate={{ backgroundColor: i <= step ? "var(--oddkin-you)" : "oklch(0.9 0.01 70)" }} />
          ))}
        </div>
        <span className="w-10 text-right text-xs text-[color:var(--muted)]">{step + 1}/3</span>
      </header>

      <AnimatePresence mode="wait">
        <motion.section
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          className="flex flex-1 flex-col pt-6"
        >
          {step === 0 && (
            <>
              <h1 className="font-display text-[32px] leading-tight">{from ? "TA 在等你。先选" : "先选"}<br />3 部你的本命</h1>
              <p className="mt-2 text-sm text-[color:var(--muted)]">同频角色会优先从这里翻出来</p>
              <div className="mt-5 grid grid-cols-3 gap-2.5">
                {WORKS.map((w) => {
                  const on = picked.includes(w.id);
                  return (
                    <motion.button
                      key={w.id}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => toggleWork(w.id)}
                      aria-pressed={on}
                      className={`relative flex min-h-[84px] flex-col justify-between overflow-hidden rounded-2xl p-3 text-left text-[14px] font-semibold leading-snug transition-colors ${on ? "bg-ink text-white" : `${MEDIA_TINT[w.media_type] ?? "bg-white"} text-ink`} shadow-[0_8px_18px_-14px_rgb(120_80_40/0.5)]`}
                    >
                      <span className={`text-[10px] font-medium ${on ? "text-white/60" : "text-[color:var(--muted)]"}`}>{MEDIA_LABEL[w.media_type] ?? ""}</span>
                      <span>{w.title.replace(/（.*）/, "")}</span>
                      {on && <span className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-[color:var(--oddkin-you)] text-[11px] text-white">✓</span>}
                    </motion.button>
                  );
                })}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="font-display text-[32px] leading-tight">你是哪一型？</h1>
              <p className="mt-2 text-sm text-[color:var(--muted)]">知道就直接选；拿不准，选更像你的那边</p>
              <div className="mt-5 flex flex-col gap-3">
                {LETTERS.map((row, i) => (
                  <div key={row.axis} className="grid grid-cols-2 gap-2.5">
                    {row.options.map((o) => {
                      const on = letters[i] === o.k;
                      return (
                        <motion.button
                          key={o.k}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          aria-pressed={on}
                          onClick={() => setLetters((l) => l.map((v, j) => (j === i ? o.k : v)))}
                          className={`relative rounded-2xl px-4 py-3 text-left ring-2 transition-colors ${on ? "bg-[color:oklch(0.96_0.04_50)] ring-[color:var(--oddkin-you)]" : "bg-white ring-transparent"}`}
                        >
                          <span className="block text-[15px] font-semibold">{o.label}</span>
                          <span className="text-xs text-[color:var(--muted)]">{o.hint}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                ))}
              </div>
              <AnimatePresence>
                {type && (
                  <motion.p initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="mt-5 text-center font-display text-5xl tracking-wider text-you">
                    {type}
                  </motion.p>
                )}
              </AnimatePresence>
            </>
          )}

          {step === 2 && type && (
            <>
              <h1 className="font-display text-[32px] leading-tight">和你同频的角色</h1>
              <p className="mt-2 text-sm text-[color:var(--muted)]">点开看看，是不是你</p>
              {twins.length > 0 ? (
                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  {twins.map((c, i) => <CharacterCard key={c.id} c={c} index={i} />)}
                </div>
              ) : (
                <p className="mt-8 rounded-2xl bg-white p-5 text-sm leading-relaxed text-[color:var(--muted)]">
                  角色库还在给 {type} 型找人，先领你的卡，新角色上架会出现在你的图鉴里。
                </p>
              )}
            </>
          )}
        </motion.section>
      </AnimatePresence>

      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        disabled={(step === 0 && picked.length === 0) || (step === 1 && !type)}
        onClick={() => (step < 2 ? setStep(step + 1) : finish())}
        className="mt-6 h-14 rounded-full bg-ink text-[17px] font-semibold text-white shadow-[0_14px_30px_-14px_rgb(30_27_38/0.7)] disabled:opacity-30"
      >
        {step === 0 ? `选好了（${picked.length}/3）` : step === 1 ? "翻出同频角色" : from ? "看看我们是哪对" : "领取我的身份卡"}
      </motion.button>
    </main>
  );
}
