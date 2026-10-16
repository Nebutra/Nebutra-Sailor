"use client";

import { toast } from "@heroui/react";
import { useShareCard } from "@nebutra/consumer-ui";
import type { RefObject } from "react";

/** Save + share bar under every result card; feedback copy lives here, logic in @nebutra/consumer-ui. */
export function CardActions({ cardRef, fileName, sharePath, shareText, shareLabel }: { cardRef: RefObject<HTMLElement | null>; fileName: string; sharePath: string; shareText: string; shareLabel: string }) {
  const { save, share } = useShareCard(cardRef, "#ffffff");
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#f0f0f0] bg-white pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5">
      <div className="mx-auto flex max-w-[480px] gap-3 px-4">
        <button type="button" onClick={async () => { await save(fileName); toast.success("已保存到相册"); }} className="h-10 flex-1 rounded-full bg-[#f5f5f5] text-[15px] font-medium text-ink">
          保存图片
        </button>
        <button
          type="button"
          onClick={async () => {
            const r = await share({ title: "奇偶 Oddkin", text: shareText, path: sharePath });
            if (r === "copied") toast.success("链接已复制，发给 TA 吧");
          }}
          className="h-10 flex-[1.6] rounded-full bg-you text-[15px] font-semibold text-white"
        >
          {shareLabel}
        </button>
      </div>
    </div>
  );
}
