"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { CHARACTERS, type Character, typeOf, WORKS } from "@/lib/catalog";
import { characterImage, useIp, workImage } from "@/lib/ip";

const SHORT: Record<string, string> = { "哪吒之魔童闹海（含前作）": "哪吒", "崩坏：星穹铁道": "星穹铁道", "名侦探柯南": "柯南" };
const short = (title: string) => SHORT[title] ?? title.replace(/（.*）/, "");
type Tab = "推荐" | "角色" | "作品";

export function Feed() {
  const ip = useIp();
  const [tab, setTab] = useState<Tab>("推荐");
  const [channel, setChannel] = useState<string | null>(null);

  const items = useMemo(() => {
    const chars = CHARACTERS.filter((c) => characterImage(ip, c.id) && (!channel || c.work === channel));
    const works = WORKS.filter((w) => !channel || w.id === channel);
    const characterCards = chars.map((c) => ({ kind: "character" as const, c }));
    const workCards = works.map((w) => ({ kind: "work" as const, w }));
    if (tab === "角色") return characterCards;
    if (tab === "作品") return workCards;
    // Interleave so the feed alternates people and works.
    const out: ({ kind: "character"; c: Character } | { kind: "work"; w: (typeof WORKS)[number] })[] = [];
    for (let i = 0; i < Math.max(characterCards.length, workCards.length); i++) {
      if (characterCards[i]) out.push(characterCards[i]!);
      if (workCards[i]) out.push(workCards[i]!);
    }
    return out;
  }, [ip, tab, channel]);

  return (
    <div className="mx-auto min-h-dvh max-w-[480px] pb-[calc(60px+env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-30 bg-white pt-[env(safe-area-inset-top)]">
        <div className="relative flex h-11 items-center justify-center">
          <span className="absolute left-4 rounded-md bg-you px-1.5 py-0.5 text-[13px] font-bold text-white">奇偶</span>
          <div className="flex gap-7" role="tablist">
            {(["推荐", "角色", "作品"] as Tab[]).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative h-11 text-[16px] ${tab === t ? "font-semibold text-ink" : "text-muted"}`}>
                {t}
                {tab === t && <span className="absolute inset-x-1/2 bottom-1.5 h-[2px] w-7 -translate-x-1/2 rounded-full bg-you" />}
              </button>
            ))}
          </div>
        </div>
        <div className="no-scrollbar flex gap-5 overflow-x-auto border-t border-black/5 px-4 py-2.5 text-[15px]">
          <button type="button" onClick={() => setChannel(null)} className={channel ? "shrink-0 text-muted" : "shrink-0 font-semibold text-ink"}>
            全部
          </button>
          {WORKS.map((w) => (
            <button key={w.id} type="button" onClick={() => setChannel(w.id)} className={`shrink-0 ${channel === w.id ? "font-semibold text-ink" : "text-muted"}`}>
              {short(w.title)}
            </button>
          ))}
        </div>
      </header>

      <main className="columns-2 gap-[5px] px-[5px] pt-[5px]">
        <Link href="/start" className="mb-[5px] block break-inside-avoid overflow-hidden rounded-[4px] bg-white">
          <div className="relative aspect-[3/4] bg-[#fff1ea]">
            <img src="/oddo/cloud.png" alt="" className="absolute bottom-0 left-[-6%] w-[68%]" />
            <img src="/oddo/butter.png" alt="" className="absolute bottom-0 right-[-8%] w-[62%]" />
          </div>
          <div className="px-2.5 pb-2.5 pt-2">
            <p className="line-clamp-2 text-[14px] leading-[1.4] text-ink">测测你和哪个角色同频，再叫上 TA 看看你们是哪对</p>
            <p className="mt-1.5 text-[12px] font-medium text-you">30 秒 · 不用注册</p>
          </div>
        </Link>

        {items.map((it) =>
          it.kind === "character" ? (
            <CharacterCard key={it.c.id} c={it.c} image={characterImage(ip, it.c.id)!} poster={workImage(ip, it.c.work)} />
          ) : (
            <Link key={it.w.id} href={`/start?w=${it.w.id}`} className="mb-[5px] block break-inside-avoid overflow-hidden rounded-[4px] bg-white">
              <img src={workImage(ip, it.w.id)} alt={it.w.title} loading="lazy" className="aspect-[3/4] w-full object-cover" />
              <div className="px-2.5 pb-2.5 pt-2">
                <p className="line-clamp-2 text-[14px] leading-[1.4] text-ink">《{short(it.w.title)}》里谁和你同频？</p>
                <p className="mt-1.5 text-[12px] text-muted">{CHARACTERS.filter((c) => c.work === it.w.id && typeOf(c)).length} 个角色已初判</p>
              </div>
            </Link>
          ),
        )}
      </main>
      <BottomNav />
    </div>
  );
}

function CharacterCard({ c, image, poster }: { c: Character; image: string; poster: string }) {
  const t = typeOf(c);
  return (
    <div className="mb-[5px] break-inside-avoid overflow-hidden rounded-[4px] bg-white">
      <img src={image} alt={c.name} loading="lazy" className="aspect-[3/4] w-full object-cover" />
      <div className="px-2.5 pb-2.5 pt-2">
        <p className="line-clamp-2 text-[14px] leading-[1.4] text-ink">{c.summary ?? c.name}</p>
        <div className="mt-2 flex items-center gap-1.5">
          <img src={poster} alt="" className="size-5 rounded-full object-cover" />
          <span className="flex-1 truncate text-[12px] text-[#666]">{c.name}</span>
          {t && <span className={`text-[12px] font-semibold ${c.mbti ? "text-you" : "text-muted"}`}>{c.mbti ? t : `${t}?`}</span>}
        </div>
      </div>
    </div>
  );
}
