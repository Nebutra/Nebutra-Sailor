"use client";
// @primitive-exempt: each swatch is a bare hit target painted in the generated colour; Button would paint it in the active theme.

import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { evaluatePairs, formatOklch, type PairResult, STEP_ROLES, type Step } from "@/lib/color";
import { useCopy } from "@/lib/use-copy";
import { Chip } from "../app/(tokens)/tokens/_components/primitives";

const BANDS = [
  { id: "backgrounds", label: "Backgrounds", labelZh: "背景层", range: "1–2", span: "col-span-2" },
  { id: "interactive", label: "Interactive", labelZh: "交互态", range: "3–5", span: "col-span-3" },
  { id: "borders", label: "Borders", labelZh: "边框", range: "6–8", span: "col-span-3" },
  { id: "solid", label: "Solid fills", labelZh: "实心强调", range: "9–10", span: "col-span-2" },
  { id: "text", label: "Text", labelZh: "文本", range: "11–12", span: "col-span-2" },
] as const;

const STEP_ROLE_ZH: Record<number, string> = {
  1: "应用画布背景",
  2: "次级浅底背景",
  3: "控件默认背景",
  4: "控件悬停背景",
  5: "控件按压激活背景",
  6: "弱分隔边框",
  7: "常规边框与焦点环",
  8: "悬停态边框",
  9: "实心主强调填充",
  10: "实心悬停态填充",
  11: "次级低对比度文本",
  12: "正文高对比度文本",
};

const PAIR_LABEL_ZH: Record<string, string> = {
  "text-on-app": "应用背景上的次级文本",
  "text-on-subtle": "浅底容器上的次级文本",
  "text-on-component": "交互控件上的次级文本",
  "strong-text": "浅底容器上的高对比正文",
  "on-solid": "实心填充上的按钮文字",
  "solid-graphic": "应用背景上的实心图形控件",
  boundary: "应用背景上的悬停边框",
};

function Swatches({ steps }: { steps: readonly Step[] }) {
  const { isZh, t } = useDesignLocale();
  const { copied, copy } = useCopy();
  const [liveMessage, setLiveMessage] = React.useState("");

  return (
    <div>
      <div className="mb-2 hidden grid-cols-12 gap-px md:grid">
        {BANDS.map((band) => (
          <p
            className={`${band.span} m-0 flex items-baseline gap-1.5 border-hairline border-t pt-2 text-muted-foreground text-xs`}
            key={band.id}
          >
            <span className="text-foreground tabular-nums">{band.range}</span>
            <span className="truncate">{isZh ? band.labelZh : band.label}</span>
          </p>
        ))}
      </div>
      {/* Inner swatch strip uses concentric rounded-md inside rounded-lg ModeFrame */}
      <div className="grid grid-cols-4 gap-px overflow-hidden rounded-md border border-hairline bg-hairline sm:grid-cols-6 md:grid-cols-12">
        {steps.map((step) => {
          const role = STEP_ROLES[step.step - 1];
          const roleLabel = isZh
            ? (STEP_ROLE_ZH[step.step] ?? role?.label ?? "")
            : (role?.label ?? "");
          const value = formatOklch(step.oklch);
          const key = `step-${step.step}`;
          return (
            <button
              aria-label={
                isZh
                  ? `复制第 ${step.step} 阶（${roleLabel}）：${value}`
                  : `Copy step ${step.step}, ${roleLabel}, ${value}`
              }
              className="group flex min-w-0 flex-col bg-card text-start focus-visible:z-10"
              key={step.step}
              onClick={() => {
                void copy(value, key);
                setLiveMessage(isZh ? `已复制第 ${step.step} 阶` : `Copied step ${step.step}`);
              }}
              type="button"
            >
              <span
                className="block h-16 w-full transition-transform duration-micro group-hover:scale-[1.02] motion-reduce:transition-none md:h-20"
                style={{ backgroundColor: step.hex }}
              />
              <span className="flex min-w-0 flex-col gap-0.5 px-2 py-2">
                <span className="font-medium text-foreground text-xs tabular-nums">
                  {step.step}
                  {copied === key ? (
                    <span className="ms-1 text-success-strong">{t("copied", "已复制")}</span>
                  ) : null}
                </span>
                <span className="truncate font-mono text-2xs text-muted-foreground">
                  {step.hex}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="sr-only">
        {liveMessage}
      </p>
      <p className="m-0 mt-2 text-muted-foreground text-xs md:hidden">
        {t(
          "1–2 backgrounds · 3–5 interactive · 6–8 borders · 9–10 solid fills · 11–12 text. Tap a swatch to copy oklch().",
          "1–2 背景层 · 3–5 交互态 · 6–8 边框 · 9–10 实心强调 · 11–12 文本。点击色块复制 oklch()。",
        )}
      </p>
    </div>
  );
}

function Verdict({ pass, label }: { pass: boolean; label: string }) {
  const { t } = useDesignLocale();
  return (
    <Chip tone={pass ? "pass" : "fail"}>
      {pass ? t("Pass", "达标") : t("Miss", "未达标")} · {label}
    </Chip>
  );
}

function PairRow({ pair }: { pair: PairResult }) {
  const { isZh } = useDesignLocale();
  const labelText = isZh ? (PAIR_LABEL_ZH[pair.id] ?? pair.label) : pair.label;
  const subLabel = isZh
    ? `${pair.fgStep === "ink" ? "自动对比墨色" : `第 ${pair.fgStep} 阶`} / 第 ${pair.bgStep} 阶`
    : `${pair.fgStep === "ink" ? "ink" : `step ${pair.fgStep}`} on step ${pair.bgStep}`;

  return (
    <li className="flex flex-col gap-2 border-hairline border-b py-3 last:border-b-0 sm:grid sm:grid-cols-[minmax(0,1fr)_3.5rem_10.5rem_10.5rem] sm:items-center sm:gap-4">
      <div className="min-w-0">
        <p className="m-0 text-foreground text-sm">{labelText}</p>
        <p className="m-0 font-mono text-muted-foreground text-xs">{subLabel}</p>
      </div>
      <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1.5 sm:contents">
        <span
          aria-hidden="true"
          className="row-span-2 flex h-9 w-14 shrink-0 items-center justify-center rounded-md border border-hairline font-medium text-sm sm:row-span-1"
          style={{ color: pair.fg, backgroundColor: pair.bg }}
        >
          Aa
        </span>
        <span className="flex items-center gap-2">
          <span className="w-14 shrink-0 whitespace-nowrap text-muted-foreground text-xs sm:hidden">
            WCAG 2
          </span>
          <span className="w-12 shrink-0 text-foreground text-sm tabular-nums">
            {pair.wcag.toFixed(2)}
            <span className="text-muted-foreground">:1</span>
          </span>
          <Verdict label={`${pair.wcagMin}`} pass={pair.passesWcag} />
        </span>
        <span className="flex items-center gap-2">
          <span className="w-14 shrink-0 whitespace-nowrap text-muted-foreground text-xs sm:hidden">
            APCA
          </span>
          <span className="w-12 shrink-0 text-foreground text-sm tabular-nums">
            <span className="text-muted-foreground">Lc </span>
            {Math.abs(pair.apca).toFixed(0)}
          </span>
          <Verdict label={`${pair.apcaMin}`} pass={pair.passesApca} />
        </span>
      </div>
    </li>
  );
}

export function PaletteModePanel({
  mode,
  steps,
}: {
  mode: "light" | "dark";
  steps: readonly Step[];
}) {
  const { isZh, t } = useDesignLocale();
  const pairs = React.useMemo(() => evaluatePairs(steps), [steps]);
  const wcagPassing = pairs.filter((pair) => pair.passesWcag).length;
  const apcaPassing = pairs.filter((pair) => pair.passesApca).length;

  return (
    <div className="flex flex-col gap-6">
      <Swatches steps={steps} />

      <div>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="m-0 text-base text-foreground">
            {isZh
              ? `对比度校验（${mode === "light" ? "亮色" : "暗色"}）`
              : `Contrast matrix, ${mode === "light" ? "light" : "dark"}`}
          </h3>
          <p className="m-0 text-muted-foreground text-xs tabular-nums">
            {isZh
              ? `WCAG 2 达标 ${wcagPassing}/${pairs.length} · APCA 达标 ${apcaPassing}/${pairs.length}`
              : `${wcagPassing} of ${pairs.length} pass WCAG 2 · ${apcaPassing} of ${pairs.length} pass APCA`}
          </p>
        </div>
        <div
          aria-hidden="true"
          className="hidden grid-cols-[minmax(0,1fr)_3.5rem_10.5rem_10.5rem] gap-4 border-hairline border-b pb-2 text-muted-foreground text-xs sm:grid"
        >
          <span>{t("Pairing", "配对场景")}</span>
          <span>{t("Sample", "示例")}</span>
          <span>{t("WCAG 2 ratio", "WCAG 2 对比度")}</span>
          <span>{t("APCA lightness", "APCA 感知对比度")}</span>
        </div>
        <ul className="m-0 list-none p-0">
          {pairs.map((pair) => (
            <PairRow key={pair.id} pair={pair} />
          ))}
        </ul>
      </div>
    </div>
  );
}
