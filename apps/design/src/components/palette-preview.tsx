"use client";
// @primitive-exempt: a miniature UI painted entirely in the generated palette; the primitives would paint it in the site theme.

import { cn } from "@nebutra/ui/utils";
import { useDesignLocale } from "@/components/locale-provider";
import { type Step, solidInk } from "@/lib/color";

// Spelled out, not templated, so the defined-css-vars guard can see every
// property this preview sets at runtime.
const STEP_VARS: Record<string, number> = {
  "--p-1": 1,
  "--p-2": 2,
  "--p-3": 3,
  "--p-4": 4,
  "--p-5": 5,
  "--p-6": 6,
  "--p-7": 7,
  "--p-8": 8,
  "--p-9": 9,
  "--p-10": 10,
  "--p-11": 11,
  "--p-12": 12,
};

/**
 * Live UI surface painted strictly from the generated 12-step palette.
 */
export function PalettePreview({
  steps,
  mode,
}: {
  steps: readonly Step[];
  mode?: "light" | "dark";
}) {
  const { isZh, t } = useDesignLocale();
  const vars: Record<string, string> = { "--p-ink": solidInk(steps) };
  for (const [name, n] of Object.entries(STEP_VARS)) {
    const step = steps.find((s) => s.step === n);
    if (step) vars[name] = step.hex;
  }

  const modeLabel =
    mode === "dark"
      ? t("Dark · .dark", "暗色 · .dark")
      : mode === "light"
        ? t("Light · :root", "亮色 · :root")
        : null;

  return (
    <div
      className="flex flex-col gap-4 rounded-lg border p-5"
      style={{ ...vars, backgroundColor: "var(--p-1)", borderColor: "var(--p-6)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md px-2 py-0.5 font-medium text-xs"
            style={{ backgroundColor: "var(--p-3)", color: "var(--p-11)" }}
          >
            {t("v2.4 Stable", "v2.4 正式版")}
          </span>
          <span
            className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-0.5 font-medium text-xs"
            style={{
              backgroundColor: "var(--p-2)",
              borderColor: "var(--p-6)",
              color: "var(--p-11)",
            }}
          >
            {t("WCAG Verified", "对比度已校验")}
          </span>
        </div>
        {modeLabel ? (
          <span className="font-mono text-xs" style={{ color: "var(--p-11)" }}>
            {modeLabel}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <p
          className={cn("m-0 font-medium text-xs", !isZh && "uppercase tracking-wider")}
          style={{ color: "var(--p-11)" }}
        >
          {t("Release notes", "版本更新说明")}
        </p>
        <p className="m-0 font-medium text-lg" style={{ color: "var(--p-12)" }}>
          {t("Tokens ship directly from the scale", "色阶令牌直接驱动全套组件")}
        </p>
        <p className="m-0 text-sm leading-relaxed" style={{ color: "var(--p-11)" }}>
          {t(
            "Secondary copy sits on step 11 over step 1 canvas; headings use step 12 for crisp AAA legibility.",
            "辅助正文采用第 11 阶立于第 1 阶画布之上，主标题采用第 12 阶确保 AAA 级清晰可读性。",
          )}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          className="shrink-0 whitespace-nowrap rounded-md px-3.5 py-2 font-medium text-sm transition-colors hover:bg-[var(--p-10)] focus-visible:outline-[color:var(--p-9)]"
          style={{ backgroundColor: "var(--p-9)", color: "var(--p-ink)" }}
          type="button"
        >
          {t("Solid CTA", "实心按钮")}
        </button>
        <button
          className="shrink-0 whitespace-nowrap rounded-md px-3.5 py-2 font-medium text-sm transition-colors hover:bg-[var(--p-4)] active:bg-[var(--p-5)] focus-visible:outline-[color:var(--p-9)]"
          style={{ backgroundColor: "var(--p-3)", color: "var(--p-11)" }}
          type="button"
        >
          {t("Soft Action", "柔和次按钮")}
        </button>
        <button
          className="shrink-0 whitespace-nowrap rounded-md border px-3.5 py-2 font-medium text-sm transition-colors hover:border-[var(--p-8)] focus-visible:outline-[color:var(--p-9)]"
          style={{ borderColor: "var(--p-7)", color: "var(--p-11)" }}
          type="button"
        >
          {t("Outline", "描边按钮")}
        </button>
      </div>

      <input
        aria-label={t("Sample input", "示例输入框")}
        className="rounded-md border bg-transparent px-3 py-2 text-sm placeholder:opacity-70 hover:border-[var(--p-8)] focus-visible:border-[var(--p-9)] focus-visible:outline-[color:var(--p-9)]"
        data-allow-native
        placeholder={t(
          "Focus input to inspect step 7 → 9 focus ring",
          "聚焦此输入框，预览第 7 → 9 阶边框与焦点环",
        )}
        style={{ borderColor: "var(--p-7)", color: "var(--p-12)" }}
        type="text"
      />

      <div
        className="rounded-md border px-3 py-2.5 text-sm leading-relaxed"
        style={{
          color: "var(--p-11)",
          borderColor: "color-mix(in oklch, var(--p-9) 28%, transparent)",
          backgroundColor: "color-mix(in oklch, var(--p-9) 10%, var(--p-1))",
        }}
      >
        {isZh ? (
          <>
            提示横幅使用 <code className="font-mono">color-mix()</code> 将 10% 第 9
            阶主色融入画布底层。
          </>
        ) : (
          <>
            Alert surface tinted via <code className="font-mono">color-mix()</code> — 10% of step 9
            over step 1 canvas.
          </>
        )}
      </div>
    </div>
  );
}
