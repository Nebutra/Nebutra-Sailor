"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CharacterCard } from "@/components/character-card";
import { sameType, WORKS } from "@/lib/catalog";
import { encodeWorks, isMbti, isScene, LETTERS } from "@/lib/flow";
import { useIp, workImage } from "@/lib/ip";
import type { MbtiType } from "@/lib/socionics";

const SHORT: Record<string, string> = { "哪吒之魔童闹海（含前作）": "哪吒", "崩坏：星穹铁道": "星穹铁道", "名侦探柯南": "柯南" };
const short = (t: string) => SHORT[t] ?? t.replace(/（.*）/, "");
const MAX = 3;

export function StartFlow() {
  const params = useSearchParams();
  const router = useRouter();
  const ip = useIp();
  const rawScene = params.get("s");
  const scene = isScene(rawScene) ? rawScene : "friend";
  const from = params.get("from"); // "<MBTI>~<works>" when TA invited this person
  const preset = params.get("w");

  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>(preset && WORKS.some((w) => w.id === preset) ? [preset] : []);
  const [letters, setLetters] = useState<(string | null)[]>([null, null, null, null]);
  const type = letters.every(Boolean) ? (letters.join("") as MbtiType) : null;
  const twins = useMemo(() => (type ? sameType(type, picked, 6) : []), [type, picked]);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX ? p : [...p, id]));

  function next() {
    if (step < 2) return setStep(step + 1);
    if (!type || !isMbti(type)) return;
    if (from) {
      const [aType, aWorks] = from.split("~");
      router.push(`/cp?a=${aType}&aw=${aWorks ?? ""}&b=${type}&bw=${encodeWorks(picked)}&s=${scene}`);
    } else {
      router.push(`/me?t=${type}&w=${encodeWorks(picked)}&s=${scene}`);
    }
  }

  const ready = (step === 0 && picked.length > 0) || (step === 1 && !!type) || step === 2;
  const cta =
    step === 0 ? (picked.length ? `下一步 ${picked.length}/${MAX}` : "至少选择 1 部") : step === 1 ? (type ? "看看谁和我同频" : "选完 4 组") : from ? "看看我们是哪对" : "生成我的卡片";

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-white">
      <header className="flex h-11 items-center px-4 pt-[env(safe-area-inset-top)]">
        <button type="button" aria-label="返回" onClick={() => (step === 0 ? router.back() : setStep(step - 1))} className="text-[22px] text-ink">
          ‹
        </button>
        <span className="ml-auto text-[13px] text-muted">{step + 1}/3</span>
      </header>

      <AnimatePresence mode="wait">
        <motion.main
          key={step}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="flex-1 overflow-y-auto px-4 pb-28"
        >
          {step === 0 && (
            <>
              <h1 className="pt-2 text-center text-[18px] font-semibold text-ink">{from ? "TA 在等你，先选你的本命" : "选择你的本命"}</h1>
              <div className="mx-auto mt-9 grid max-w-[313px] grid-cols-3 gap-x-[17px] gap-y-[19px]">
                {WORKS.map((w) => {
                  const on = picked.includes(w.id);
                  return (
                    <button key={w.id} type="button" aria-pressed={on} onClick={() => toggle(w.id)} className="relative aspect-square overflow-hidden rounded-[4px] bg-[#eee]">
                      <img src={workImage(ip, w.id)} alt="" className="absolute inset-0 size-full object-cover" />
                      <span className={`absolute inset-0 transition-colors ${on ? "bg-black/25" : "bg-gradient-to-t from-black/45 via-black/0 to-black/0"}`} />
                      <span className="absolute bottom-1 left-1.5 right-1 text-left text-[14px] leading-tight text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.35)]">{short(w.title)}</span>
                      <span className={`absolute right-1 top-1 grid size-5 place-items-center rounded-full border text-[11px] font-bold leading-none ${on ? "border-you bg-you text-white" : "border-white bg-black/5"}`}>{on ? "✓" : ""}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="pt-2 text-center text-[18px] font-semibold text-ink">你的 MBTI</h1>
              <p className="mt-1.5 text-center text-[13px] text-muted">知道就直接选，拿不准选更像你的那边</p>
              <div className="mt-6 flex flex-col gap-5">
                {LETTERS.map((row, i) => (
                  <div key={row.axis}>
                    <p className="mb-2 text-[13px] text-muted">{row.axis}</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {row.options.map((o) => {
                        const on = letters[i] === o.k;
                        return (
                          <button
                            key={o.k}
                            type="button"
                            aria-pressed={on}
                            onClick={() => setLetters((l) => l.map((v, j) => (j === i ? o.k : v)))}
                            className={`rounded-[6px] px-3.5 py-3 text-left transition-colors ${on ? "bg-[#fff1ea] ring-1 ring-inset ring-you" : "bg-[#f5f5f5]"}`}
                          >
                            <span className={`block text-[15px] font-semibold ${on ? "text-you" : "text-ink"}`}>{o.label}</span>
                            <span className="text-[12px] text-muted">{o.hint}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              {type && <p className="mt-6 text-center text-[32px] font-bold tracking-wider text-you">{type}</p>}
            </>
          )}

          {step === 2 && type && (
            <>
              <h1 className="pt-2 text-center text-[18px] font-semibold text-ink">和你同频的 {type}</h1>
              <p className="mt-1.5 text-center text-[13px] text-muted">点一下翻开</p>
              {twins.length > 0 ? (
                <div className="mt-6 grid grid-cols-3 gap-2.5">
                  {twins.map((c, i) => (
                    <CharacterCard key={c.id} c={c} index={i} />
                  ))}
                </div>
              ) : (
                <p className="mt-10 text-center text-[14px] text-muted">角色库还在给 {type} 找人</p>
              )}
            </>
          )}
        </motion.main>
      </AnimatePresence>

      <footer className="fixed inset-x-0 bottom-0 bg-white pb-[max(12px,env(safe-area-inset-bottom))] pt-2.5">
        <div className="mx-auto flex max-w-[480px] gap-4 px-5">
          <button type="button" onClick={() => (step === 0 ? router.back() : setStep(step - 1))} className="h-10 flex-1 rounded-full bg-[#f5f5f5] text-[15px] font-medium text-ink">
            上一步
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={next}
            className="h-10 flex-1 rounded-full bg-you text-[15px] font-medium text-white disabled:bg-[#ffc4ae]"
          >
            {cta}
          </button>
        </div>
      </footer>
    </div>
  );
}
