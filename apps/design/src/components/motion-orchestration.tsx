"use client";

import { AnimateIn, AnimateInGroup } from "@nebutra/ui/components";
import { Slider, ToggleGroup, ToggleGroupItem } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import {
  MotionControls,
  pickOne,
  ReducedMotionNotice,
  type Speed,
  usePrefersReducedMotion,
  useSeen,
} from "@/components/motion-kit";
import { usePlayhead } from "@/components/motion-playhead";
import type { ScaleStep, SpringPreset } from "@/lib/motion/roles";
import { type PresetName, springSettleMs } from "@/lib/motion/spring";
import { itemOffset, itemOpacity, staggerDelays, timelineDurationMs } from "@/lib/motion/timeline";

const ROWS = [
  { id: "overview", en: "Overview", zh: "项目概览" },
  { id: "usage", en: "Usage", zh: "用量监控" },
  { id: "billing", en: "Billing", zh: "账单结算" },
  { id: "members", en: "Members", zh: "团队成员" },
  { id: "audit", en: "Audit log", zh: "审计日志" },
  { id: "settings", en: "Settings", zh: "系统设置" },
  { id: "webhooks", en: "Webhooks", zh: "事件回调" },
] as const;

const COUNT_LIMITS = { min: 3, max: ROWS.length, step: 1 } as const;

const STAGGER_ZH: Record<string, string> = {
  tight: "紧凑",
  normal: "标准",
  loose: "舒缓",
};

const PRESET_ZH: Record<PresetName, string> = {
  snappy: "清脆",
  smooth: "顺滑",
  bouncy: "弹性",
};

export function MotionOrchestration({
  presets,
  staggers,
  distance,
}: {
  presets: SpringPreset[];
  staggers: ScaleStep[];
  /** The travel each row makes while entering: the largest step of the distance scale. */
  distance: ScaleStep;
}) {
  const { isZh, t } = useDesignLocale();
  const [stepName, setStepName] = React.useState(
    staggers.find((step) => step.name === "normal")?.name ?? staggers[0]?.name ?? "",
  );
  const [presetName, setPresetName] = React.useState(
    presets.find((preset) => preset.name === "smooth")?.name ?? presets[0]?.name ?? "",
  );
  const [count, setCount] = React.useState(6);
  const [speed, setSpeed] = React.useState<Speed>(1);
  const [consented, setConsented] = React.useState(false);
  const [reference, setReference] = React.useState(0);

  const reduced = usePrefersReducedMotion();
  const mounted = React.useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const [stageRef, seen] = useSeen<HTMLDivElement>();

  const step = staggers.find((item) => item.name === stepName);
  const preset = presets.find((item) => item.name === presetName);
  const gap = step?.amount ?? 0;
  const spring = preset?.params ?? { stiffness: 170, damping: 26, mass: 1 };
  const settleMs = springSettleMs(spring);
  const delays = staggerDelays(count, gap);
  const totalMs = Math.round(timelineDurationMs(count, gap, settleMs));

  const head = usePlayhead(totalMs, speed);
  const { play } = head;
  const canPlay = seen && (!reduced || consented);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new configuration replays
  React.useEffect(() => {
    if (canPlay) play();
  }, [canPlay, play, stepName, presetName, count]);

  const replay = () => {
    setConsented(true);
    play();
    setReference((n) => n + 1);
  };

  return (
    <div className="flex flex-col gap-7">
      <ReducedMotionNotice />
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div className="flex flex-col gap-2">
          <span
            className={cn("text-2xs text-muted-foreground", !isZh && "uppercase tracking-label")}
          >
            {t("Stagger", "错峰间隔")}
          </span>
          <ToggleGroup
            aria-label={t("Stagger step", "错峰间隔步进")}
            onValueChange={(next) => setStepName((current) => pickOne(next) ?? current)}
            size="sm"
            type="single"
            value={stepName}
          >
            {staggers.map((item) => (
              <ToggleGroupItem
                className="shrink-0 whitespace-nowrap tabular-nums"
                key={item.name}
                value={item.name}
              >
                {isZh ? (STAGGER_ZH[item.name] ?? item.name) : item.name} · {item.value}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="flex flex-col gap-2">
          <span
            className={cn("text-2xs text-muted-foreground", !isZh && "uppercase tracking-label")}
          >
            {t("Spring", "弹簧预设")}
          </span>
          <ToggleGroup
            aria-label={t("Spring preset", "弹簧预设")}
            onValueChange={(next) => setPresetName((current) => pickOne(next) ?? current)}
            size="sm"
            type="single"
            value={presetName}
          >
            {presets.map((item) => (
              <ToggleGroupItem
                className="shrink-0 whitespace-nowrap"
                key={item.name}
                value={item.name}
              >
                {isZh ? PRESET_ZH[item.name] : item.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <Slider
          label={t("Rows", "列表行数")}
          max={COUNT_LIMITS.max}
          min={COUNT_LIMITS.min}
          onValueChange={setCount}
          step={COUNT_LIMITS.step}
          value={count}
          wrapperClassName="min-w-52 flex-1"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-5" ref={stageRef}>
        <div className="flex min-w-0 flex-col gap-2 md:col-span-2">
          <span
            className={cn("text-2xs text-muted-foreground", !isZh && "uppercase tracking-label")}
          >
            {t("Interface", "界面预览")}
          </span>
          {delays.map((delay, index) => {
            const row = ROWS[index];
            return (
              <div
                className="flex h-9 items-center rounded-[var(--radius-md)] border border-hairline bg-background px-3 text-foreground text-sm"
                key={row?.id ?? index}
                style={{
                  opacity: itemOpacity(head.time, delay, spring),
                  transform: `translateY(${itemOffset(head.time, delay, spring, distance.amount)}px)`,
                }}
              >
                <span className="truncate">{isZh ? row?.zh : row?.en}</span>
              </div>
            );
          })}
        </div>
        <div className="flex min-w-0 flex-col gap-2 md:col-span-3">
          <span
            className={cn(
              "text-2xs text-muted-foreground tabular-nums",
              !isZh && "uppercase tracking-label",
            )}
          >
            {isZh ? `时间轴甘特图 · 总计 ${totalMs} ms` : `Timeline · ${totalMs} ms`}
          </span>
          <div className="relative flex flex-col gap-2">
            {delays.map((delay, index) => {
              const row = ROWS[index];
              return (
                <div
                  className="relative h-9 rounded-[var(--radius-md)] border border-hairline bg-muted/30"
                  key={row?.id ?? index}
                >
                  <div
                    className="absolute inset-y-2 overflow-hidden rounded-full bg-muted"
                    style={{
                      left: `${(delay / totalMs) * 100}%`,
                      width: `${(settleMs / totalMs) * 100}%`,
                    }}
                  >
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${itemOpacity(head.time, delay, spring) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <span
              aria-hidden
              className="absolute inset-y-0 w-px bg-foreground"
              style={{ left: `${(head.time / totalMs) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <Slider
          aria-label={t("Playhead", "播放指针")}
          formatValue={(value) => `${value} ms`}
          label={t("Playhead — drag to scrub", "播放指针 — 拖动逐帧推演")}
          max={totalMs}
          min={0}
          onValueChange={(value: number) => head.seek(value)}
          step={1}
          value={Math.round(head.time)}
        />
        <MotionControls onReplay={replay} onSpeedChange={setSpeed} speed={speed} />
      </div>

      <div className="flex flex-col gap-3 border-hairline border-t pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span
            className={cn("text-2xs text-muted-foreground", !isZh && "uppercase tracking-label")}
          >
            {t(
              'Live Component · AnimateInGroup stagger="normal"',
              '实装原语 · AnimateInGroup stagger="normal"',
            )}
          </span>
          <span className="text-muted-foreground text-xs">
            {t("Replays with the button above", "点击上方重播同步触发")}
          </span>
        </div>
        <div className="min-h-44">
          {mounted ? (
            <AnimateInGroup key={reference} stagger="normal">
              {ROWS.slice(0, 4).map((row) => (
                <AnimateIn key={row.id} preset="fadeUp">
                  <div className="mb-2 flex h-9 items-center rounded-[var(--radius-md)] border border-hairline bg-background px-3 text-foreground text-sm">
                    {isZh ? row.zh : row.en}
                  </div>
                </AnimateIn>
              ))}
            </AnimateInGroup>
          ) : null}
        </div>
      </div>
    </div>
  );
}
