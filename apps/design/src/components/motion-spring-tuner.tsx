"use client";

import {
  CopyButton,
  Input,
  Label,
  Slider,
  ToggleGroup,
  ToggleGroupItem,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import {
  MotionControls,
  ReducedMotionNotice,
  type Speed,
  usePrefersReducedMotion,
  useSeen,
} from "@/components/motion-kit";
import { usePlayhead } from "@/components/motion-playhead";
import { SpringCurveSvg } from "@/components/motion-spring-curve";
import { springCss, springJs, springTokenJson, toTokenName } from "@/lib/motion/codegen";
import type { SpringPreset } from "@/lib/motion/roles";
import {
  dampingRatio,
  describeFeel,
  type PresetName,
  SPRING_LIMITS,
  type SpringParams,
  springOvershoot,
  springSettleMs,
  springValue,
} from "@/lib/motion/spring";

const FORMATS = [
  { id: "token", label: "Token", labelZh: "令牌 JSON" },
  { id: "css", label: "CSS", labelZh: "CSS" },
  { id: "js", label: "JS", labelZh: "JS" },
] as const;
type Format = (typeof FORMATS)[number]["id"];

const PRESET_LABEL_ZH: Record<PresetName, string> = {
  snappy: "清脆 snappy",
  smooth: "顺滑 smooth",
  bouncy: "弹性 bouncy",
};

function describeFeelZh(params: SpringParams): string {
  const zeta = dampingRatio(params);
  if (zeta < 0.5) return "强弹性欠阻尼：多次回弹振荡后收敛。";
  if (zeta < 0.95) return "清脆微超调：轻微越过终点后迅速归位。";
  if (zeta <= 1.05) return "临界阻尼：零超调回弹，以最快速度平滑收敛。";
  return "过阻尼：无超调但阻尼偏重，末端缓慢贴合终点。";
}

function Readout({ label, value, isZh }: { label: string; value: string; isZh: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-[var(--radius-md)] border border-hairline bg-muted/20 px-3 py-2">
      <span className={cn("text-2xs text-muted-foreground", !isZh && "uppercase tracking-label")}>
        {label}
      </span>
      <span className="font-mono text-foreground text-sm tabular-nums">{value}</span>
    </div>
  );
}

export function MotionSpringTuner({ presets }: { presets: SpringPreset[] }) {
  const { isZh, t } = useDesignLocale();
  const start = presets.find((preset) => preset.name === "smooth") ?? presets[0];
  const [params, setParams] = React.useState<SpringParams>(
    start?.params ?? { stiffness: 170, damping: 26, mass: 1 },
  );
  const [name, setName] = React.useState("custom");
  const [format, setFormat] = React.useState<Format>("token");
  const [speed, setSpeed] = React.useState<Speed>(1);
  const [consented, setConsented] = React.useState(false);

  const reduced = usePrefersReducedMotion();
  const [stageRef, seen] = useSeen<HTMLDivElement>();
  const settleMs = springSettleMs(params);
  const head = usePlayhead(settleMs, speed);
  const canPlay = seen && (!reduced || consented);
  const { play } = head;

  // Every slider move restarts the animation, so the feel of a change is immediate.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the three params are the trigger
  React.useEffect(() => {
    if (!canPlay) return;
    play();
  }, [canPlay, play, params.stiffness, params.damping, params.mass]);

  const active = presets.find(
    (preset) =>
      preset.params.stiffness === params.stiffness &&
      preset.params.damping === params.damping &&
      preset.params.mass === params.mass,
  );

  const set = (key: keyof SpringParams) => (value: number) =>
    setParams((current) => ({ ...current, [key]: value }));

  const code = React.useMemo(() => {
    if (format === "token") return springTokenJson(name, params);
    if (format === "css") return springCss(name, params);
    return springJs(name, params);
  }, [format, name, params]);

  const value = springValue(params, head.time / 1000);
  const overshoot = springOvershoot(params);
  const tokenName = toTokenName(name);

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-6">
        <ReducedMotionNotice />
        <div className="flex flex-col gap-2">
          <span
            className={cn("text-2xs text-muted-foreground", !isZh && "uppercase tracking-label")}
          >
            {t("Start from preset", "选择基础预设")}
          </span>
          <ToggleGroup
            aria-label={t("Spring preset", "弹簧预设")}
            onValueChange={(next) => {
              const preset = presets.find((item) => item.name === next);
              if (preset) setParams(preset.params);
            }}
            size="sm"
            type="single"
            value={active?.name ?? ""}
          >
            {presets.map((preset) => (
              <ToggleGroupItem
                className="shrink-0 whitespace-nowrap"
                key={preset.name}
                value={preset.name}
              >
                {isZh ? PRESET_LABEL_ZH[preset.name] : preset.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="flex flex-col gap-5">
          <Slider
            label={t("Stiffness", "刚度 (Stiffness)")}
            max={SPRING_LIMITS.stiffness.max}
            min={SPRING_LIMITS.stiffness.min}
            onValueChange={set("stiffness")}
            step={SPRING_LIMITS.stiffness.step}
            value={params.stiffness}
          />
          <Slider
            label={t("Damping", "阻尼 (Damping)")}
            max={SPRING_LIMITS.damping.max}
            min={SPRING_LIMITS.damping.min}
            onValueChange={set("damping")}
            step={SPRING_LIMITS.damping.step}
            value={params.damping}
          />
          <Slider
            label={t("Mass", "质量 (Mass)")}
            max={SPRING_LIMITS.mass.max}
            min={SPRING_LIMITS.mass.min}
            onValueChange={set("mass")}
            step={SPRING_LIMITS.mass.step}
            value={params.mass}
          />
        </div>
        <p className="m-0 rounded-[var(--radius-md)] border border-hairline bg-muted/20 px-3 py-2 text-neutral-11 text-sm leading-snug">
          {isZh ? describeFeelZh(params) : describeFeel(params)}
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <div
          className="rounded-[var(--radius-lg)] border border-hairline bg-muted/30 p-3"
          ref={stageRef}
        >
          <SpringCurveSvg
            label={
              isZh
                ? `弹簧响应曲线：刚度 ${params.stiffness}，阻尼 ${params.damping}，质量 ${params.mass}`
                : `Response curve, stiffness ${params.stiffness}, damping ${params.damping}, mass ${params.mass}`
            }
            markerMs={head.time}
            params={params}
          />
        </div>
        <div className="relative flex h-16 items-center overflow-hidden rounded-[var(--radius-lg)] border border-hairline bg-muted/30 px-4">
          <div className="relative w-full">
            <div className="relative" style={{ transform: `translateX(${value * 70}%)` }}>
              <span className="block size-8 rounded-[var(--radius-md)] bg-primary" />
            </div>
            <span
              aria-hidden
              className="absolute -inset-y-3 left-[70%] border-hairline border-l border-dashed" // allow-physical: a time-axis marker placed by percentage from the physical left
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Readout isZh={isZh} label={t("Settles", "收敛时长")} value={`${settleMs} ms`} />
          <Readout
            isZh={isZh}
            label={t("Overshoot", "超调幅度")}
            value={`${(overshoot * 100).toFixed(0)}%`}
          />
          <Readout
            isZh={isZh}
            label={t("Damping ratio", "阻尼比 ζ")}
            value={dampingRatio(params).toFixed(2)}
          />
        </div>
        <MotionControls
          onReplay={() => {
            setConsented(true);
            play();
          }}
          onSpeedChange={setSpeed}
          speed={speed}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-3 border-hairline border-t pt-6 lg:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex w-full max-w-xs flex-col gap-1.5">
            <Label htmlFor="spring-token-name">{t("Token name", "令牌名称")}</Label>
            <Input
              id="spring-token-name"
              onChange={(event) => setName(event.currentTarget.value)}
              size="sm"
              value={name}
            />
            <span className="font-mono text-2xs text-muted-foreground">
              --spring-{tokenName}-easing
            </span>
          </div>
          <ToggleGroup
            aria-label={t("Output format", "导出代码格式")}
            onValueChange={(next) => {
              const found = FORMATS.find((item) => item.id === next);
              if (found) setFormat(found.id);
            }}
            size="sm"
            type="single"
            value={format}
          >
            {FORMATS.map((item) => (
              <ToggleGroupItem className="shrink-0 whitespace-nowrap" key={item.id} value={item.id}>
                {isZh ? item.labelZh : item.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="relative rounded-[var(--radius-lg)] border border-hairline bg-muted/30">
          <div className="absolute top-2 end-2">
            <CopyButton
              size="sm"
              successMessage={isZh ? `已复制 ${format.toUpperCase()}` : `Copied ${format}`}
              value={code}
            />
          </div>
          <pre className="m-0 max-h-80 overflow-auto p-4 pe-14 font-mono text-foreground text-xs leading-relaxed">
            <code>{code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
