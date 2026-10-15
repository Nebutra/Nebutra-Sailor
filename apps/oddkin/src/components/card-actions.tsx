"use client";

import { Button, toast } from "@heroui/react";
import { domToPng } from "modern-screenshot";
import type { RefObject } from "react";

/** Save the card as a PNG and share a link — the two actions every result card ends with. */
export function CardActions({
  cardRef,
  fileName,
  sharePath,
  shareText,
  shareLabel,
}: {
  cardRef: RefObject<HTMLElement | null>;
  fileName: string;
  sharePath: string;
  shareText: string;
  shareLabel: string;
}) {
  async function save() {
    if (!cardRef.current) return;
    const url = await domToPng(cardRef.current, { scale: 3, backgroundColor: "#fcf8f3" });
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}.png`;
    a.click();
    toast.success("卡片已保存");
  }

  async function share() {
    const url = new URL(sharePath, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title: "奇偶 Oddkin", text: shareText, url });
        return;
      } catch {
        // dismissed — fall through to copy
      }
    }
    await navigator.clipboard.writeText(`${shareText} ${url}`);
    toast.success("链接已复制，发给 TA 吧");
  }

  return (
    <div className="grid grid-cols-[1fr_1.2fr] gap-2.5">
      <Button fullWidth variant="secondary" size="lg" className="h-14 rounded-full bg-white text-[16px] font-semibold" onPress={save}>
        保存卡片
      </Button>
      <Button fullWidth variant="primary" size="lg" className="h-14 rounded-full bg-[color:var(--oddkin-you)] text-[16px] font-semibold text-white" onPress={share}>
        {shareLabel}
      </Button>
    </div>
  );
}
