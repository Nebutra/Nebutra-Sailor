import type { Metadata } from "next";
import { LocaleText } from "@/components/locale-provider";
import { PaletteStudio } from "@/components/palette-studio";
import { oklchToHex } from "@/lib/color";
import { scales } from "@/lib/tokens";
import { Mono } from "../../(tokens)/tokens/_components/primitives";

export const metadata: Metadata = {
  title: "Palette — Ecosystem",
  description:
    "OKLCH color studio: generate 12-step Light and Dark scales from one seed color, audit WCAG 2 and APCA contrast, preview live components, and export CSS or DTCG tokens.",
};

function brandSeed(): string {
  const blue = scales("light").find((scale) => scale.name === "blue");
  const solid = blue?.steps.find((step) => step.token.name.endsWith(".9"));
  return solid?.hex ?? oklchToHex({ l: 0.6, c: 0, h: 0 });
}

export default function PalettePage() {
  const seed = brandSeed();

  return (
    <div className="flex flex-col gap-6 pt-8 pb-16">
      <header className="flex max-w-3xl flex-col gap-2.5" data-eyebrow="ecosystem / palette">
        <h1 className="m-0 text-4xl text-foreground leading-heading tracking-display">
          <LocaleText en="Palette" zh="色彩工作台" />
        </h1>
        <p className="m-0 text-base text-neutral-11 leading-relaxed sm:text-lg">
          <LocaleText
            en={
              <>
                Derive calibrated 12-step Light and Dark <Mono>oklch()</Mono> scales from a single
                seed color, audit every semantic pairing against WCAG 2 and APCA, and export
                ready-to-ship CSS or DTCG tokens.
              </>
            }
            zh={
              <>
                从单一主色种子实时推导亮暗双模式 12 阶 <Mono>oklch()</Mono> 色板，逐项校验 WCAG 2 与
                APCA 感知对比度，并一键导出 CSS 变量与 DTCG 标准令牌。
              </>
            }
          />
        </p>
      </header>

      <PaletteStudio defaultSeed={seed} />
    </div>
  );
}
