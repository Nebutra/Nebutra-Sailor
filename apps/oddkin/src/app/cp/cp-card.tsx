"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { CardActions } from "@/components/card-actions";
import { Oddo } from "@/components/oddo";
import { type Character, cpMatches, work } from "@/lib/catalog";
import { decodeWorks, formFor, isMbti, isScene, SCENES } from "@/lib/flow";
import { characterImage, useIp, workImage } from "@/lib/ip";
import { RELATION_LABEL, TOUGH_RELATION_NOTE } from "@/lib/socionics";

const RELATION_NAME: Record<string, string> = {
  lovers: "恋人", ambiguous: "暧昧", besties: "闺蜜", soulmates: "知己", family: "家人", mentor: "师徒",
  master_servant: "主从", partners: "搭档", rivals: "对手", nemesis: "宿敌", frenemies: "亦敌亦友", childhood: "青梅竹马", betrayal: "反目",
};

export function CpCard() {
  const p = useSearchParams();
  const ip = useIp();
  const a = p.get("a");
  const b = p.get("b");
  const rawScene = p.get("s");
  const scene = isScene(rawScene) ? rawScene : "friend";
  const favs = [...decodeWorks(p.get("aw")), ...decodeWorks(p.get("bw"))];
  const cardRef = useRef<HTMLDivElement>(null);

  if (!isMbti(a) || !isMbti(b)) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <Link href="/" className="text-you">链接不完整，回首页</Link>
      </main>
    );
  }
  const { relation, matches } = cpMatches(a, b, scene, favs, 3);
  const label = RELATION_LABEL[relation];
  const top = matches[0];
  const pic = (c: Character) => characterImage(ip, c.id) ?? workImage(ip, c.work);

  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-white pb-36">
      <div ref={cardRef} className="bg-white px-4 pb-6 pt-[max(16px,env(safe-area-inset-top))]">
        {top ? (
          <div className="relative grid grid-cols-2 gap-[3px] overflow-hidden rounded-[8px]">
            <img src={pic(top.asA)} alt={top.asA.name} className="aspect-[3/4] w-full object-cover" />
            <img src={pic(top.asB)} alt={top.asB.name} className="aspect-[3/4] w-full object-cover" />
            <span className="absolute left-3 top-3 rounded-md bg-you px-1.5 py-0.5 text-[12px] font-bold text-white">奇偶</span>
            <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2 py-0.5 text-[12px] text-white backdrop-blur">{a} · {top.asA.name}</span>
            <span className="absolute bottom-2 right-2 rounded-full bg-black/45 px-2 py-0.5 text-[12px] text-white backdrop-blur">{top.asB.name} · {b}</span>
          </div>
        ) : (
          <div className="flex justify-center rounded-[8px] bg-[#fff4ee] pt-4">
            <Oddo form={formFor(a)} size={150} />
            <Oddo form={formFor(b)} size={150} flip />
          </div>
        )}
        <p className="mt-4 text-[13px] text-muted">{SCENES.find((s) => s.id === scene)?.label} · {a} × {b}</p>
        <h1 className="mt-1 text-[22px] font-bold leading-snug">
          我们是「{label.name}」{top ? `，像《${work(top.pair.work)?.title.replace(/（.*）/, "")}》的${top.asA.name}和${top.asB.name}` : ""}
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#444]">{label.line}</p>
        {top?.pair.note && (
          <p className="mt-3 rounded-[8px] bg-[#f7f7f7] px-3 py-2.5 text-[14px] leading-relaxed text-[#555]">
            {top.pair.relation.map((r) => RELATION_NAME[r] ?? r).join(" / ")} · {top.pair.note}
          </p>
        )}
        {label.tough && <p className="mt-3 text-[13px] leading-relaxed text-[#666]">{TOUGH_RELATION_NOTE}</p>}
        <p className="mt-4 text-[11px] text-muted">「哪对」基于社会人格学类型间关系理论与角色 AI 初判，属于娱乐内容，不能预测你们关系的好坏</p>
      </div>

      {matches.length > 1 && (
        <section className="px-4">
          <h2 className="mb-2 text-[15px] font-semibold">也很像</h2>
          <div className="grid grid-cols-2 gap-[5px]">
            {matches.slice(1).map((m) => (
              <div key={`${m.pair.a}${m.pair.b}`} className="overflow-hidden rounded-[4px] bg-[#f7f7f7]">
                <div className="grid grid-cols-2 gap-[2px]">
                  <img src={pic(m.asA)} alt="" className="aspect-[3/4] w-full object-cover" />
                  <img src={pic(m.asB)} alt="" className="aspect-[3/4] w-full object-cover" />
                </div>
                <p className="px-2 py-2 text-[13px] leading-snug">{m.asA.name} & {m.asB.name}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <CardActions
        cardRef={cardRef}
        fileName={`oddkin-${a}-${b}`}
        sharePath={`/cp?${p.toString()}`}
        shareText={`我们是「${label.name}」${top ? `，像${top.asA.name}和${top.asB.name}` : ""}：`}
        shareLabel="发给 TA"
      />
    </div>
  );
}
