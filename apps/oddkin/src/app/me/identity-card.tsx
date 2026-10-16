"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { CardActions } from "@/components/card-actions";
import { CharacterTile, shortTitle } from "@/components/character-tile";
import { NoteText, NoteTopBar, topic } from "@/components/note";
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

  useEffect(() => {
    if (!isMbti(t)) return;
    try {
      localStorage.setItem("oddkin:me", `t=${t}&w=${encodeWorks(works)}&s=${scene}`);
    } catch {
      // storage blocked — the link itself still carries the card
    }
  }, [t, works, scene]);

  if (!isMbti(t)) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <Link href="/start" className="text-you">还没有卡片，去测一测</Link>
      </main>
    );
  }
  const twins = sameType(t, works, 3);
  const invite = `/join?from=${t}~${encodeWorks(works)}&s=${scene}`;

  const first = twins[0];
  const titles = works.map((w) => shortTitle(work(w)?.title));

  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-white pb-[calc(72px+env(safe-area-inset-bottom))]">
      <NoteTopBar action={{ href: "/start", label: "再测一次" }} />
      <div ref={cardRef} className="bg-white pb-5">
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[linear-gradient(170deg,#fff7f2_0%,#ffe6d8_100%)]">
          <div className="absolute inset-x-0 top-[9%] text-center">
            <p className="text-[15px] tracking-[0.2em] text-[#b07a5e]">我的同频人格</p>
            <p className="mt-1 text-[76px] font-bold leading-none tracking-[0.04em] text-ink">{t}</p>
          </div>
          <Oddo form={formFor(t)} size={290} priority className="absolute bottom-[4%] left-1/2 -translate-x-1/2" />
        </div>
        <NoteText
          title={<>我是 {t}，和我同频的是{first ? ` ${first.name}` : "……"}</>}
          tags={[t, ...titles.map(topic), ...(first ? [topic(first.name)] : [])].filter((x, i, a) => x && a.indexOf(x) === i)}
          meta="奇偶 Oddkin · 类型为本人自报；角色类型为 AI 初判，带 ? 的还有争议 · 仅供娱乐"
        >
          <p>
            本命{titles.length ? `是${titles.join("、")}` : "还没选"}。
            {first ? `和我同频的 ${t} 里，排第一的是《${shortTitle(work(first.work)?.title)}》的${first.name}。` : `角色库还在给 ${t} 找人。`}
          </p>
        </NoteText>
        {twins.length > 0 && (
          <section className="mt-5 border-t border-[#f0f0f0] px-4 pt-4">
            <h2 className="text-[14px] text-[#666]">同频角色 {twins.length}</h2>
            <div className="mt-2.5 grid grid-cols-3 gap-[5px]">
              {twins.map((c) => (
                <CharacterTile key={c.id} c={c} caption />
              ))}
            </div>
          </section>
        )}
      </div>
      <CardActions cardRef={cardRef} fileName={`oddkin-${t}`} sharePath={invite} shareText={`我是 ${t}，来看看我们是哪对：`} shareLabel="邀请 TA 一起测" />
    </div>
  );
}
