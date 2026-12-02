import { ButtonLink } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import { DurationCarriers } from "@/components/duration-carriers";
import { LocaleText } from "@/components/locale-provider";
import { MotionRoleDemos } from "@/components/motion-role-demos";
import { SpringCurveSvg } from "@/components/motion-spring-curve";
import {
  distanceSteps,
  motionRoles,
  plainTokens,
  type ScaleStep,
  springPresets,
  staggerSteps,
} from "@/lib/motion/roles";
import { dampingRatio, describeFeel, springOvershoot } from "@/lib/motion/spring";
import { durations, easings, motionComposites } from "@/lib/tokens";
import { Mono, PageHeader, Section, Table } from "../_components/primitives";
import { CollapsibleRawDrawer, CopyTokenPill } from "../_components/token-interactive";
import { SimpleRow, SimpleTableHead } from "../_components/token-rows";

export const metadata: Metadata = {
  title: "Motion — Foundations",
  description:
    "Interaction motion roles, spring physics, duration rails, and reduced-motion contracts.",
};

const RAIL_CYCLE_MS = 900;

function msOf(duration: string): number {
  const value = Number.parseFloat(duration);
  if (Number.isNaN(value)) return RAIL_CYCLE_MS;
  return duration.trim().endsWith("ms") ? value : value * 1000;
}

function railKeyframes(values: string[]): string {
  const longest = Math.max(...values.map(msOf), 1);
  return values
    .map((duration) => {
      const ms = msOf(duration);
      const stop = Math.min(100, (ms / RAIL_CYCLE_MS) * 100);
      const width = Math.max(6, (ms / longest) * 100);
      return `@keyframes rail-${ms} { 0% { width: 0%; } ${stop.toFixed(3)}% { width: ${width.toFixed(2)}%; } 100% { width: ${width.toFixed(2)}%; } }`;
    })
    .join("\n");
}

function DurationBar({ duration, easing }: { duration: string; easing: string }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-muted">
      <div
        className="h-full rounded-full bg-primary motion-safe:animate-[var(--rail)_var(--cycle)_var(--rail-ease)_infinite] motion-reduce:w-full"
        style={{
          ["--rail" as string]: `rail-${msOf(duration)}`,
          ["--cycle" as string]: `${RAIL_CYCLE_MS}ms`,
          ["--rail-ease" as string]: easing,
        }}
      />
    </div>
  );
}

function StaggerStrip({ step, longest }: { step: ScaleStep; longest: number }) {
  const total = longest * 4;
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-hairline bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <CopyTokenPill label={step.cssVar} value={`var(${step.cssVar})`} />
        <span className="font-mono text-muted-foreground text-xs tabular-nums">{step.value}</span>
      </div>
      <div aria-hidden className="relative mt-1 h-9">
        {[0, 1, 2, 3, 4].map((index) => (
          <span
            className="absolute h-1.5 rounded-full bg-primary"
            key={index}
            style={{
              left: `${((index * step.amount) / total) * 76}%`,
              top: `${index * 7}px`,
              width: "24%",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function DistanceBar({ step, longest }: { step: ScaleStep; longest: number }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-hairline bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <CopyTokenPill label={step.cssVar} value={`var(${step.cssVar})`} />
        <span className="font-mono text-muted-foreground text-xs tabular-nums">{step.value}</span>
      </div>
      <div aria-hidden className="mt-1 h-2 rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${(step.amount / longest) * 100}%` }}
        />
      </div>
    </div>
  );
}

export default function MotionPage() {
  const rails = durations("light");
  const roles = motionRoles();
  const springs = springPresets();
  const staggers = staggerSteps();
  const distances = distanceSteps();
  const curves = easings("light");
  const composites = motionComposites("light");

  const allRawMotionTokens = [
    ...composites,
    ...plainTokens("spring"),
    ...plainTokens("stagger"),
    ...plainTokens("distance"),
    ...rails,
    ...curves,
  ];

  return (
    <div>
      <PageHeader
        actions={
          <ButtonLink href="/motion-lab" size="sm" variant="outline">
            <LocaleText en="Open Motion Lab" zh="打开动效实验室" />
          </ButtonLink>
        }
        eyebrow="tokens / motion"
        title="Motion"
        titleZh="微动效令牌"
      >
        <p>
          <LocaleText
            en="Motion tokens are organized by interaction intent — enter, exit, swap, shared, and press — with built-in reduced-motion fallbacks."
            zh="微动效按交互意图（进入、退出、切换、共享位移、按压）定义，并内置无障碍减弱动态降级策略。"
          />
        </p>
      </PageHeader>

      <Section
        note={
          <p>
            <LocaleText
              en="Compare full motion beside reduced motion at 1× or 0.25× playback speed."
              zh="支持以 1× 或 0.25× 慢放对比完整动效与无障碍减弱动态（仅保留透明度过渡）的表现。"
            />
          </p>
        }
        title="Interaction roles"
        titleZh="五大交互角色"
      >
        <MotionRoleDemos roles={roles} />
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Authored from physical stiffness, damping, and mass so CSS linear() curves and JS springs stay identical."
              zh="由刚度、阻尼与质量物理参数统一编译生成，确保 CSS 曲线与 JS 弹簧完全同源。"
            />
          </p>
        }
        title="Spring presets"
        titleZh="弹簧物理预设"
      >
        <div className="grid gap-4 md:grid-cols-3">
          {springs.map((spring) => {
            const overshoot = springOvershoot(spring.params) * 100;
            const cssVar = `--spring-${spring.name}`;
            return (
              <figure
                className="m-0 flex flex-col gap-3 rounded-lg border border-hairline bg-card p-4"
                key={spring.name}
              >
                <SpringCurveSvg
                  label={`${spring.name} spring response curve`}
                  params={spring.params}
                />
                <figcaption className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <CopyTokenPill label={cssVar} value={`var(${cssVar})`} />
                    <span className="font-mono text-muted-foreground text-xs tabular-nums">
                      {spring.duration.value}
                    </span>
                  </div>
                  <span className="font-mono text-2xs text-muted-foreground tabular-nums">
                    ζ {dampingRatio(spring.params).toFixed(2)} · overshoot {overshoot.toFixed(1)}% ·{" "}
                    {describeFeel(spring.params)}
                  </span>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Four duration rails tested on real UI controls, paired with easing curves."
              zh="在真实控件上体验四档时长轨道与缓动曲线。"
            />
          </p>
        }
        title="Durations & easing"
        titleZh="时长轨道与缓动曲线"
      >
        <div className="mb-8">
          <DurationCarriers />
        </div>

        <style
          dangerouslySetInnerHTML={{ __html: railKeyframes(rails.map((r) => r.token.resolved)) }}
        />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-lg border border-hairline bg-card p-5">
            <h3 className="m-0 font-sans text-base text-foreground">
              <LocaleText en="Duration rails" zh="时长轨道" />
            </h3>
            {rails.map((rail) => {
              const cssVar = rail.token.cssVar ?? "";
              return (
                <div key={cssVar}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <CopyTokenPill value={rail.use.utility ?? `var(--${cssVar})`} />
                    <Mono className="text-muted-foreground">{rail.token.resolved}</Mono>
                  </div>
                  <DurationBar duration={rail.token.resolved} easing="var(--ease-out)" />
                </div>
              );
            })}
          </div>

          <div className="space-y-4 rounded-lg border border-hairline bg-card p-5">
            <h3 className="m-0 font-sans text-base text-foreground">
              <LocaleText en="Easing curves" zh="缓动曲线" />
            </h3>
            {curves.map((curve) => {
              const cssVar = curve.token.cssVar ?? "";
              return (
                <div key={cssVar}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <CopyTokenPill value={curve.use.utility ?? `var(--${cssVar})`} />
                    <Mono className="truncate text-muted-foreground">{curve.token.resolved}</Mono>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full w-1/3 rounded-full bg-primary motion-safe:animate-[token-sweep_600ms_infinite_alternate]"
                      style={{ animationTimingFunction: curve.token.resolved }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Section>

      <Section
        note={
          <p>
            <LocaleText
              en="Sibling stagger intervals and spatial travel offsets."
              zh="列表连续入场错峰间隔与空间位移幅度。"
            />
          </p>
        }
        title="Stagger & distance"
        titleZh="错峰间隔与位移尺度"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            {staggers.map((step) => (
              <StaggerStrip
                key={step.cssVar}
                longest={Math.max(...staggers.map((s) => s.amount))}
                step={step}
              />
            ))}
          </div>
          <div className="flex flex-col gap-3">
            {distances.map((step) => (
              <DistanceBar
                key={step.cssVar}
                longest={Math.max(...distances.map((s) => s.amount))}
                step={step}
              />
            ))}
          </div>
        </div>

        <CollapsibleRawDrawer
          count={allRawMotionTokens.length}
          labelEn="Inspect all raw motion CSS variables"
          labelZh="查看全部微动效底层 CSS 变量表"
        >
          <Table>
            <SimpleTableHead />
            <tbody>
              {allRawMotionTokens.map((item, index) => (
                <SimpleRow index={index} item={item} key={item.token.path.join(".")} />
              ))}
            </tbody>
          </Table>
        </CollapsibleRawDrawer>
      </Section>

      <style>{`@keyframes token-sweep { from { transform: translateX(0); } to { transform: translateX(200%); } }`}</style>
    </div>
  );
}
