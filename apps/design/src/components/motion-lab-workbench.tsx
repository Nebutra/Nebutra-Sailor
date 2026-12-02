"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@nebutra/ui/primitives";
import { useDesignLocale } from "@/components/locale-provider";
import { MotionGallery } from "@/components/motion-gallery";
import { MotionInterruptTest } from "@/components/motion-interrupt-test";
import { MotionOrchestration } from "@/components/motion-orchestration";
import { MotionReducedCompare } from "@/components/motion-reduced-compare";
import { MotionSpringTuner } from "@/components/motion-spring-tuner";
import type { ScaleStep, SpringPreset } from "@/lib/motion/roles";

export function MotionLabWorkbench({
  presets,
  staggers,
  distance,
  pressDuration,
}: {
  presets: SpringPreset[];
  staggers: ScaleStep[];
  distance: ScaleStep;
  pressDuration: string;
}) {
  const { t } = useDesignLocale();

  return (
    <Tabs defaultValue="spring">
      <TabsList aria-label={t("Motion Lab workbenches", "动效实验室工作台")}>
        <TabsTrigger value="spring">{t("Spring Physics", "弹簧物理调校")}</TabsTrigger>
        <TabsTrigger value="choreography">
          {t("Choreography & Stagger", "错峰与时间轴编排")}
        </TabsTrigger>
        <TabsTrigger value="interrupt">
          {t("Interrupt & Reduced Motion", "打断恢复与无障碍降级")}
        </TabsTrigger>
        <TabsTrigger value="surfaces">{t("Live Surfaces", "组件动效实装")}</TabsTrigger>
      </TabsList>

      <TabsContent className="mt-4 text-foreground" value="spring">
        <div className="flex flex-col gap-5 rounded-[var(--radius-lg)] border border-hairline bg-card p-5 sm:p-6">
          <p className="m-0 max-w-3xl text-muted-foreground text-sm leading-relaxed">
            {t(
              "Stiffness pulls toward the target, damping resists oscillation, and mass sets inertia. Both the CSS linear() curve and JS spring output derive directly from these three numbers.",
              "刚度决定牵引力，阻尼抑制振荡，质量决定惯性。下方响应曲线、CSS linear() 采样函数与 JS 弹簧配置均由同一组物理方程实时解算。",
            )}
          </p>
          <MotionSpringTuner presets={presets} />
        </div>
      </TabsContent>

      <TabsContent className="mt-4 text-foreground" value="choreography">
        <div className="flex flex-col gap-5 rounded-[var(--radius-lg)] border border-hairline bg-card p-5 sm:p-6">
          <p className="m-0 max-w-3xl text-muted-foreground text-sm leading-relaxed">
            {t(
              "Stagger offsets each item’s start time by n × step while sharing the same spring curve. Drag the playhead to inspect frame-by-frame overlap across tight, normal, and loose intervals.",
              "错峰编排通过 n × 步进延迟依次启动子项并共享同一弹簧曲线。拖动播放指针即可逐帧观察紧凑、标准与舒缓三档间隔的总体收敛时长。",
            )}
          </p>
          <MotionOrchestration distance={distance} presets={presets} staggers={staggers} />
        </div>
      </TabsContent>

      <TabsContent className="mt-4 flex flex-col gap-5 text-foreground" value="interrupt">
        <div className="flex flex-col gap-5 rounded-[var(--radius-lg)] border border-hairline bg-card p-5 sm:p-6">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-base text-foreground">
              {t("Mid-Flight Interruption", "中途打断与动量继承")}
            </h2>
            <p className="m-0 max-w-3xl text-muted-foreground text-sm leading-relaxed">
              {t(
                "Trigger a move, then click again before arrival. Compare teleporting restarts and zero-velocity retargeting against momentum-preserving spring physics.",
                "触发位移后在抵达终点前再次点击，直观对比「重置起点」、「无速度重定向」与「保留速度动量的物理弹簧」三条轨迹差异。",
              )}
            </p>
          </div>
          <MotionInterruptTest presets={presets} />
        </div>

        <div className="flex flex-col gap-5 rounded-[var(--radius-lg)] border border-hairline bg-card p-5 sm:p-6">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-base text-foreground">
              {t("Reduced-Motion Parity", "无障碍减弱动态对比")}
            </h2>
            <p className="m-0 max-w-3xl text-muted-foreground text-sm leading-relaxed">
              {t(
                "Reduced motion strips spatial travel and scale while preserving opacity transitions so state changes remain clear without vestibular strain.",
                "无障碍降级策略移除空间位移与缩放，仅保留透明度过渡，在消除前庭眩晕风险的同时清晰传达状态变化。",
              )}
            </p>
          </div>
          <MotionReducedCompare pressDuration={pressDuration} />
        </div>
      </TabsContent>

      <TabsContent className="mt-4 text-foreground" value="surfaces">
        <div className="flex flex-col gap-5 rounded-[var(--radius-lg)] border border-hairline bg-card p-5 sm:p-6">
          <p className="m-0 max-w-3xl text-muted-foreground text-sm leading-relaxed">
            {t(
              "Production primitives exercised live — modal entrance/exit asymmetry, Sonner toast stacking, FLIP list projection, and instant keyboard-first command surfaces.",
              "在真实生产原语中检验动效令牌——非对称进出场模态框、Sonner 通知堆栈编排、FLIP 列表平滑重排与键盘优先命令面板。",
            )}
          </p>
          <MotionGallery />
        </div>
      </TabsContent>
    </Tabs>
  );
}
