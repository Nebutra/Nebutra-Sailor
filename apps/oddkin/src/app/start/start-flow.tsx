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
              <h1 className="pt-3 text-center text-[20px] font-semibold">{from ? "TA 在等你，先选你的本命" : "选择你的本命"}</h1>
              <p className="mt-1.5 text-center text-[13px] text-muted">同频角色会先从这里找</p>
              <div className="mt-6 grid grid-cols-3 gap-3">
                {WORKS.map((w) => {
                  const on = picked.includes(w.id);
                  return (
                    <button key={w.id} type="button" aria-pressed={on} onClick={() => toggle(w.id)} className="relative aspect-square overflow-hidden rounded-[6px] bg-[#eee]">
                      <img src={workImage(ip, w.id)} alt="" className="absolute inset-0 size-full object-cover" />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0" />
                      <span className="absolute bottom-1.5 left-2 right-2 text-left text-[14px] font-medium leading-tight text-white">{short(w.title)}</span>
                      <span className={`absolute right-1.5 top-1.5 grid size-[18px] place-items-center rounded-full border-[1.5px] text-[11px] ${on ? "border-you bg-you text-white" : "border-white/90 bg-black/10"}`}>{on ? "✓" : ""}</span>
                      {on && <span className="absolute inset-0 rounded-[6px] ring-2 ring-inset ring-you" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="pt-3 text-center text-[20px] font-semibold">你的 MBTI</h1>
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
                            className={`rounded-[8px] px-3.5 py-3 text-left transition-colors ${on ? "bg-[#fff1ea] ring-1 ring-inset ring-you" : "bg-[#f5f5f5]"}`}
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
              <h1 className="pt-3 text-center text-[20px] font-semibold">和你同频的 {type}</h1>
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

      <footer className="fixed inset-x-0 bottom-0 bg-white pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto flex max-w-[480px] gap-3 px-4">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className="h-11 flex-1 rounded-full bg-[#f5f5f5] text-[15px] font-medium text-ink">
              上一步
            </button>
          )}
          <button
            type="button"
            disabled={!ready}
            onClick={next}
            className="h-11 flex-[1.6] rounded-full bg-you text-[15px] font-semibold text-white disabled:bg-[#ffc9b3]"
          >
            {cta}
          </button>
        </div>
      </footer>
    </div>
  );
}
