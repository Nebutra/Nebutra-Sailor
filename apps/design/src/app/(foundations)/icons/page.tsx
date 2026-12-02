import * as AllIcons from "@nebutra/icons";
import type { Metadata } from "next";
import { IconGallery } from "@/components/icon-gallery";
import { LocaleText } from "@/components/locale-provider";
import { Mono } from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Icons — Foundations",
  description:
    "Interactive Geist icon workbench with bilingual search, live size/weight/tone controls, and one-click Import, React JSX, or SVG copy.",
};

export default function IconsPage() {
  const count = Object.keys(AllIcons).filter((name) => name !== "IconProps").length;

  return (
    <div className="flex flex-col gap-6 pt-8 pb-16">
      <header className="flex max-w-3xl flex-col gap-2.5" data-eyebrow="foundations / icons">
        <h1 className="m-0 text-4xl text-foreground leading-heading tracking-display">
          <LocaleText en="Icons" zh="图标库" />
        </h1>
        <p className="m-0 text-base text-neutral-11 leading-relaxed sm:text-lg">
          <LocaleText
            en={
              <>
                <span className="tabular-nums">{count}</span> tree-shakable vector icons in{" "}
                <Mono>@nebutra/icons</Mono> — search in English or Chinese, tune size, weight, and
                semantic tone, and click any glyph to copy its import, JSX, or clean SVG.
              </>
            }
            zh={
              <>
                <Mono>@nebutra/icons</Mono> 共收录 <span className="tabular-nums">{count}</span>{" "}
                枚可按需摇树的矢量图标——支持中英文语义检索、实时调节尺寸与字重色调，点击任意图标即可一键复制导入语句、JSX
                或纯净 SVG。
              </>
            }
          />
        </p>
      </header>

      <IconGallery />
    </div>
  );
}
