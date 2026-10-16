"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { CardActions } from "@/components/card-actions";
import { Oddo } from "@/components/oddo";
import { sameType, typeOf, work } from "@/lib/catalog";
import { decodeWorks, encodeWorks, formFor, isMbti, isScene } from "@/lib/flow";
import { characterImage, useIp, workImage } from "@/lib/ip";

export function IdentityCard() {
  const params = useSearchParams();
  const ip = useIp();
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

  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-white pb-36">
      <div ref={cardRef} className="bg-white px-4 pb-6 pt-[max(16px,env(safe-area-inset-top))]">
        <div className="relative overflow-hidden rounded-[8px] bg-[#fff4ee] pt-4">
          <span className="absolute left-3 top-3 rounded-md bg-you px-1.5 py-0.5 text-[12px] font-bold text-white">奇偶</span>
          <Oddo form={formFor(t)} size={230} priority className="mx-auto" />
        </div>
        <h1 className="mt-4 text-[22px] font-bold leading-snug">我是 {t}，和我同频的是{twins[0] ? ` ${twins[0].name}` : "……"}</h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[#666]">
          本命：{works.length ? works.map((w) => work(w)?.title.replace(/（.*）/, "")).join("、") : "还没选"}
        </p>
        {twins.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {twins.map((c) => (
              <div key={c.id} className="overflow-hidden rounded-[6px] bg-[#f5f5f5]">
                <img src={characterImage(ip, c.id) ?? workImage(ip, c.work)} alt="" className="aspect-[3/4] w-full object-cover" />
                <p className="truncate px-1.5 pb-1.5 pt-1 text-[13px] font-medium">{c.name}</p>
                <p className="truncate px-1.5 pb-2 text-[11px] text-muted">{work(c.work)?.title.replace(/（.*）/, "")} · {c.mbti ? typeOf(c) : `${typeOf(c)}?`}</p>
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 text-[11px] text-muted">类型为本人自报；角色类型为 AI 初判，带 ? 的还有争议 · 仅供娱乐</p>
      </div>
      <CardActions cardRef={cardRef} fileName={`oddkin-${t}`} sharePath={invite} shareText={`我是 ${t}，来看看我们是哪对：`} shareLabel="邀请 TA 一起测" />
    </div>
  );
}
