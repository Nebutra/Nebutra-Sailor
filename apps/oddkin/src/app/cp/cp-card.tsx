"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { CardActions } from "@/components/card-actions";
import { CharacterTile, shortTitle } from "@/components/character-tile";
import { NoteText, NoteTopBar, topic } from "@/components/note";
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
        <Link href="/" className="text-you">链接不完整，回首页</Link>
      </main>
    );
  }
  const { relation, matches } = cpMatches(a, b, scene, favs, 3);
  const label = RELATION_LABEL[relation];
  const top = matches[0];

  const sceneLabel = SCENES.find((x) => x.id === scene)?.label;
  const topWork = top ? shortTitle(work(top.pair.work)?.title) : "";

  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-white pb-[calc(72px+env(safe-area-inset-bottom))]">
      <NoteTopBar action={{ href: "/start", label: "我也测" }} />
      <div ref={cardRef} className="bg-white pb-5">
        {top ? (
          <div className="grid aspect-[4/3] w-full grid-cols-2 gap-[2px] bg-white">
            <CharacterTile c={top.asA} caption rounded="" aspect="h-full" />
            <CharacterTile c={top.asB} caption rounded="" aspect="h-full" />
          </div>
        ) : (
          <div className="flex aspect-[4/3] w-full items-end justify-center bg-[linear-gradient(170deg,#fff7f2_0%,#ffe6d8_100%)] pb-6">
            <Oddo form={formFor(a)} size={170} />
            <Oddo form={formFor(b)} size={170} flip />
          </div>
        )}
        <NoteText
          title={`我们是「${label.name}」`}
          tags={[a, b, topic(label.name), ...(top ? [topic(topWork)] : [])].filter((x, i, arr) => x && arr.indexOf(x) === i)}
          meta={`${sceneLabel} · ${a} × ${b} · 「哪对」基于社会人格学类型间关系理论与角色 AI 初判，属于娱乐内容，不能预测你们关系的好坏`}
        >
          <p>
            {top ? `像《${topWork}》的${top.asA.name}和${top.asB.name}。` : ""}
            {label.line}
          </p>
          {top?.pair.note && (
            <p className="text-[15px] text-[#666]">
              {top.pair.relation.map((r) => RELATION_NAME[r] ?? r).join(" / ")} · {top.pair.note}
            </p>
          )}
          {label.tough && <p className="text-[15px] text-[#666]">{TOUGH_RELATION_NOTE}</p>}
        </NoteText>
      </div>

      {matches.length > 1 && (
        <section className="border-t border-[#f0f0f0] px-4 pb-4 pt-4">
          <h2 className="text-[14px] text-[#666]">也很像 {matches.length - 1}</h2>
          <div className="mt-2.5 grid grid-cols-2 gap-[5px]">
            {matches.slice(1).map((m) => (
              <div key={`${m.pair.a}${m.pair.b}`} className="overflow-hidden rounded-[4px] bg-[#fafafa]">
                <div className="grid grid-cols-2 gap-[2px]">
                  <CharacterTile c={m.asA} rounded="" />
                  <CharacterTile c={m.asB} rounded="" />
                </div>
                <p className="truncate px-2 py-2 text-[14px] font-medium leading-snug">{m.asA.name} & {m.asB.name}</p>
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
