"use client";
// @primitive-exempt: the seed chips are bare colour hit targets painted in the colour they pick.

import { brand } from "@nebutra/brand/metadata";
import {
  ColorPickerPopover,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { LocaleText, useDesignLocale } from "@/components/locale-provider";
import { generatePalette, hexToOklch, normalizeHex, oklchToHex } from "@/lib/color";
import { PaletteExport } from "./palette-export";
import { PaletteModePanel } from "./palette-mode-panel";
import { PalettePreview } from "./palette-preview";

const HUES = [
  { id: "red", label: "Red", labelZh: "红", h: 25 },
  { id: "orange", label: "Orange", labelZh: "橙", h: 55 },
  { id: "amber", label: "Amber", labelZh: "琥珀", h: 85 },
  { id: "lime", label: "Lime", labelZh: "青柠", h: 125 },
  { id: "green", label: "Green", labelZh: "绿", h: 155 },
  { id: "teal", label: "Teal", labelZh: "青", h: 185 },
  { id: "cyan", label: "Cyan", labelZh: "蓝绿", h: 215 },
  { id: "blue", label: "Blue", labelZh: "蓝", h: 255 },
  { id: "violet", label: "Violet", labelZh: "紫罗兰", h: 290 },
  { id: "magenta", label: "Magenta", labelZh: "品红", h: 335 },
] as const;

const NAME_RE = /^[a-z][a-z0-9-]*$/u;

function StudioModeFrame({
  mode,
  children,
}: {
  mode: "light" | "dark";
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        mode === "dark" && "dark",
        "rounded-[var(--radius-lg)] border border-hairline bg-card p-5 text-foreground sm:p-6",
      )}
    >
      <p className="m-0 mb-4 flex items-baseline gap-2 text-sm">
        <span className="font-medium text-foreground">
          {mode === "dark" ? (
            <LocaleText en="Dark" zh="暗色模式" />
          ) : (
            <LocaleText en="Light" zh="亮色模式" />
          )}
        </span>
        <code className="font-mono text-muted-foreground text-xs">
          {mode === "dark" ? ".dark" : ":root"}
        </code>
      </p>
      {children}
    </div>
  );
}

/**
 * Cohesive OKLCH Color Studio.
 *
 * Compact top seed bar (picker + hex + token prefix + live OKLCH readout + 1-click hue pills)
 * driving three focused studio views: Scales & Contrast, Component Preview, and Export Tokens.
 */
export function PaletteStudio({ defaultSeed }: { defaultSeed: string }) {
  const { isZh, t } = useDesignLocale();
  const [text, setText] = React.useState(defaultSeed);
  const [name, setName] = React.useState("brand");

  const seed = normalizeHex(text);
  const lastValid = React.useRef(defaultSeed);
  if (seed) lastValid.current = seed;
  const active = seed ?? lastValid.current;

  const palette = React.useMemo(() => generatePalette(active), [active]);
  const validName = NAME_RE.test(name);
  const safeName = validName ? name : "brand";

  React.useEffect(() => {
    const fromUrl = normalizeHex(new URLSearchParams(window.location.search).get("seed") ?? "");
    if (fromUrl) setText(fromUrl);
  }, []);

  React.useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("seed", active.slice(1));
    window.history.replaceState(null, "", url);
  }, [active]);

  const seedOklch = hexToOklch(active);
  const presets = React.useMemo(
    () => HUES.map((hue) => ({ ...hue, hex: oklchToHex({ l: 0.58, c: 0.19, h: hue.h }) })),
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Compact Top Seed Studio Card */}
      <div className="flex flex-col gap-3.5 rounded-[var(--radius-lg)] border border-hairline bg-muted/20 p-4">
        {/* Row 1: Color picker + Hex + Token name + OKLCH live readout */}
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-muted-foreground text-xs">{t("Seed", "种子色")}</span>
            <ColorPickerPopover
              onChange={(hex) => setText(hex)}
              triggerClassName="h-8 w-14"
              value={active}
            />
          </div>

          <div className="flex w-36 flex-col gap-1.5 sm:w-40">
            <label className="text-muted-foreground text-xs" htmlFor="palette-hex">
              {t("Hex", "十六进制色值")}
            </label>
            <Input
              aria-invalid={seed ? undefined : true}
              autoComplete="off"
              className="font-mono"
              id="palette-hex"
              onChange={(event) => setText(event.target.value)}
              size="sm"
              spellCheck={false}
              value={text}
            />
          </div>

          <div className="flex w-36 flex-col gap-1.5 sm:w-44">
            <label className="text-muted-foreground text-xs" htmlFor="palette-name">
              {t("Token name", "令牌前缀")}
            </label>
            <Input
              aria-invalid={validName ? undefined : true}
              autoComplete="off"
              className="font-mono"
              id="palette-name"
              onChange={(event) => setName(event.target.value.trim())}
              size="sm"
              spellCheck={false}
              value={name}
            />
          </div>

          <div
            aria-live="polite"
            className="flex min-h-8 min-w-0 flex-1 basis-60 flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-md)] border border-hairline bg-background px-3 py-1.5 text-xs"
          >
            {seed ? (
              <span className="font-mono text-foreground tabular-nums">
                oklch({seedOklch.l.toFixed(3)} {seedOklch.c.toFixed(3)} {seedOklch.h.toFixed(1)})
              </span>
            ) : (
              <span className="text-destructive-strong">
                {isZh
                  ? `色值格式无效（需为 #rgb 或 #rrggbb），当前保留 ${lastValid.current}。`
                  : `Invalid hex — holding ${lastValid.current}. Use #rgb or #rrggbb.`}
              </span>
            )}
            {!validName ? (
              <span className="text-destructive-strong">
                {t(
                  'Token names require lowercase letters, digits, and hyphens — exporting as "brand".',
                  '令牌前缀仅支持小写字母、数字与连字符，导出将回退为 "brand"。',
                )}
              </span>
            ) : (
              <span className="font-mono text-muted-foreground">--{safeName}-1…12</span>
            )}
          </div>
        </div>

        {/* Row 2: 1-click preset hue pills */}
        <div className="flex flex-wrap items-center gap-2 border-hairline border-t pt-3">
          <span className="me-1 shrink-0 whitespace-nowrap text-muted-foreground text-xs">
            {t("Start from a hue", "快速预设色相")}
          </span>
          {defaultSeed ? (
            <button
              aria-label={isZh ? `使用 ${brand.name} 品牌色` : `Use the ${brand.name} brand color`}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] border border-hairline bg-background px-2.5 py-1 font-medium text-xs transition-colors hover:bg-accent hover:text-foreground",
                active.toLowerCase() === defaultSeed.toLowerCase()
                  ? "border-foreground/25 bg-accent text-foreground"
                  : "text-muted-foreground",
              )}
              onClick={() => setText(defaultSeed)}
              type="button"
            >
              <span
                aria-hidden="true"
                className="size-3 rounded-full border border-hairline"
                style={{ backgroundColor: defaultSeed }}
              />
              {brand.name}
            </button>
          ) : null}
          {presets.map((preset) => {
            const hueLabel = isZh ? preset.labelZh : preset.label;
            const isActive = active.toLowerCase() === preset.hex.toLowerCase();
            return (
              <button
                aria-label={isZh ? `使用${preset.labelZh}色种子` : `Use ${preset.label} seed`}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] border border-hairline bg-background px-2.5 py-1 font-medium text-xs transition-colors hover:bg-accent hover:text-foreground",
                  isActive
                    ? "border-foreground/25 bg-accent text-foreground"
                    : "text-muted-foreground",
                )}
                key={preset.id}
                onClick={() => setText(preset.hex)}
                type="button"
              >
                <span
                  aria-hidden="true"
                  className="size-3 rounded-full border border-hairline"
                  style={{ backgroundColor: preset.hex }}
                />
                {hueLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Studio Tabs */}
      <Tabs defaultValue="scales">
        <TabsList aria-label={t("Palette studio views", "色彩工作台视图")}>
          <TabsTrigger value="scales">{t("Scales & Contrast", "12 阶色板与对比度")}</TabsTrigger>
          <TabsTrigger value="preview">{t("Component Preview", "组件实装预览")}</TabsTrigger>
          <TabsTrigger value="export">{t("Export Tokens", "导出 CSS 与 DTCG")}</TabsTrigger>
        </TabsList>

        <TabsContent className="mt-4 flex flex-col gap-5 text-foreground" value="scales">
          <p className="m-0 text-muted-foreground text-sm">
            {t(
              "Steps 1–2 are backgrounds, 3–5 interactive states, 6–8 borders, 9–10 solid fills, and 11–12 accessible text. Click any swatch to copy its oklch() value.",
              "第 1–2 阶为背景层，3–5 阶为交互态，6–8 阶为边框，9–10 阶为实心强调，11–12 阶为无障碍文本。点击任意色块即可复制 oklch() 色值。",
            )}
          </p>
          <StudioModeFrame mode="light">
            <PaletteModePanel mode="light" steps={palette.light} />
          </StudioModeFrame>
          <StudioModeFrame mode="dark">
            <PaletteModePanel mode="dark" steps={palette.dark} />
          </StudioModeFrame>
        </TabsContent>

        <TabsContent className="mt-4 flex flex-col gap-4 text-foreground" value="preview">
          <p className="m-0 text-muted-foreground text-sm">
            {t(
              "Live UI surfaces wired directly to the generated 12-step scale: soft controls step 3 → 4 → 5, solid CTAs step 9 → 10, and tinted callouts mix 10% of step 9 in OKLCH.",
              "直接绑定当前 12 阶色板的实时组件预览：柔和按钮遵循 3 → 4 → 5 阶状态递进，实心主按钮使用 9 → 10 阶，提示横幅通过 OKLCH 混合 10% 第 9 阶主色。",
            )}
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            <PalettePreview mode="light" steps={palette.light} />
            <PalettePreview mode="dark" steps={palette.dark} />
          </div>
        </TabsContent>

        <TabsContent className="mt-4 flex flex-col gap-4 text-foreground" value="export">
          <p className="m-0 text-muted-foreground text-sm">
            {t(
              "CSS variables scope Light to :root and Dark to .dark alongside --contrast ink; DTCG JSON exports structured OKLCH components with sRGB hex fallbacks.",
              "CSS 变量自动按 :root（亮色）与 .dark（暗色）作用域组织并附带反白对比墨色；DTCG JSON 同时输出结构化 OKLCH 分量与 sRGB 十六进制回退值。",
            )}
          </p>
          <PaletteExport name={safeName} palette={palette} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
