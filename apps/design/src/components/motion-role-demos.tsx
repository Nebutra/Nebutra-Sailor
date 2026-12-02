"use client";

import { Badge, Button } from "@nebutra/ui/primitives";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import {
  MotionControls,
  ReducedMotionNotice,
  type Speed,
  Stage,
  slowFactor,
  slowStyle,
  usePlayback,
  usePrefersReducedMotion,
  useSeen,
} from "@/components/motion-kit";
import { parseMs, roleFrames, roleTransition } from "@/lib/motion/role-frames";
import type { RoleId, RoleSpec, TokenFact } from "@/lib/motion/roles";

/** One of two equal slots separated by the role's distance token. */
const SLOT_WIDTH = "calc((100% - var(--motion-shared-distance)) / 2)";

const ROLE_META_ZH: Record<RoleId, { title: string; description: string }> = {
  enter: {
    title: "enter · 入场浮现",
    description: "新表面、浮层或反馈卡片进入视野，伴随柔和减速缓动与短距离位移。",
  },
  exit: {
    title: "exit · 快速退场",
    description: "元素响应关闭并迅速让出空间，时长短于入场以保持交互干脆利落。",
  },
  swap: {
    title: "swap · 原位切换",
    description: "同一锚点位置的新旧内容交叉过渡，保持视觉焦点稳定。",
  },
  shared: {
    title: "shared · 共享迁移",
    description: "活动指示器或共享元素在相邻槽位间平滑滑移，由顺滑物理弹簧驱动。",
  },
  press: {
    title: "press · 按压回弹",
    description: "按钮与可点击控件触达瞬间的微缩回弹手势，提供即时物理确认。",
  },
};

/** Short form of a resolved value: a long linear() list collapses to its stop count. */
function show(fact: TokenFact, isZh: boolean): string {
  if (fact.value.startsWith("linear(")) {
    const count = fact.value.split(",").length;
    return isZh ? `linear() · ${count} 采样点` : `linear() · ${count} stops`;
  }
  return fact.value;
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded-[var(--radius-sm)] bg-muted px-1.5 py-0.5 font-mono text-2xs text-foreground tabular-nums">
      {children}
    </code>
  );
}

function RoleStage({
  role,
  reduced,
  nonce,
  speed,
  autoplay,
}: {
  role: RoleSpec;
  reduced: boolean;
  nonce: number;
  speed: Speed;
  autoplay: boolean;
}) {
  const { isZh, t } = useDesignLocale();
  const [ref, seen] = useSeen<HTMLDivElement>();
  const on = usePlayback(nonce, seen && (autoplay || nonce > 0));
  const frames = roleFrames(role.id, reduced);
  const transition = roleTransition(role.id, frames.property);
  const pose = (frame: { rest: React.CSSProperties; active: React.CSSProperties }) => ({
    ...(on ? frame.active : frame.rest),
    transition,
  });

  // Press is a gesture, not a state: it lands, is held for a beat, and lets go.
  const [pressed, setPressed] = React.useState(false);
  const holdMs = parseMs(role.duration.value) * slowFactor(speed) + 450;
  React.useEffect(() => {
    if (role.id !== "press") return;
    setPressed(on);
    if (!on) return;
    const id = window.setTimeout(() => setPressed(false), holdMs);
    return () => window.clearTimeout(id);
  }, [on, role.id, holdMs]);

  const label = reduced ? t("Reduced motion", "减弱动态") : t("Full motion", "完整动效");
  return (
    <div ref={ref} style={slowStyle(speed)}>
      <Stage label={label}>
        {role.id === "enter" || role.id === "exit" ? (
          <div
            className="flex items-center gap-2 rounded-[var(--radius-md)] border border-hairline bg-card px-3 py-2 shadow-ambient-sm"
            style={pose(frames.subject)}
          >
            <Badge variant="success">{t("live", "运行中")}</Badge>
            <span className="text-foreground text-xs">
              {isZh ? "边缘服务已上线" : "edge-service deployed"}
            </span>
          </div>
        ) : null}

        {role.id === "swap" ? (
          <div className="relative grid h-9 w-40 place-items-center">
            <div
              className="absolute inset-0 grid place-items-center rounded-[var(--radius-md)] border border-hairline bg-card text-foreground text-xs shadow-ambient-sm"
              style={pose(frames.subject)}
            >
              {t("Overview", "项目概览")}
            </div>
            <div
              className="absolute inset-0 grid place-items-center rounded-[var(--radius-md)] border border-hairline bg-card text-foreground text-xs shadow-ambient-sm"
              style={frames.partner ? pose(frames.partner) : undefined}
            >
              {t("Deployments", "部署记录")}
            </div>
          </div>
        ) : null}

        {role.id === "shared" ? (
          <div
            className="relative grid w-56 grid-cols-2"
            style={{ gap: "var(--motion-shared-distance)" }}
          >
            <div className="h-10 rounded-[var(--radius-md)] border border-hairline border-dashed" />
            <div className="h-10 rounded-[var(--radius-md)] border border-hairline border-dashed" />
            <div
              className="absolute inset-y-0 left-0 grid place-items-center rounded-[var(--radius-md)] bg-primary text-primary-foreground text-xs" // allow-physical: the pose frames move on the x axis, so the slots anchor physically
              style={{ ...pose(frames.subject), width: SLOT_WIDTH }}
            >
              {t("Build", "构建")}
            </div>
            {frames.partner ? (
              <div
                className="absolute inset-y-0 right-0 grid place-items-center rounded-[var(--radius-md)] bg-primary text-primary-foreground text-xs" // allow-physical: the pose frames move on the x axis, so the slots anchor physically
                style={{ ...pose(frames.partner), width: SLOT_WIDTH }}
              >
                {t("Build", "构建")}
              </div>
            ) : null}
          </div>
        ) : null}

        {role.id === "press" ? (
          <Button
            className="shrink-0 whitespace-nowrap"
            size="sm"
            style={{
              ...(pressed ? frames.subject.active : frames.subject.rest),
              transition,
            }}
            tabIndex={-1}
            type="button"
          >
            {t("Deploy", "立即部署")}
          </Button>
        ) : null}
      </Stage>
    </div>
  );
}

export function MotionRoleDemos({ roles }: { roles: RoleSpec[] }) {
  const { isZh, t } = useDesignLocale();
  const [speed, setSpeed] = React.useState<Speed>(1);
  const [nonce, setNonce] = React.useState(0);
  const osReduced = usePrefersReducedMotion();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <MotionControls
          onReplay={() => setNonce((n) => n + 1)}
          onSpeedChange={setSpeed}
          speed={speed}
        />
        <ReducedMotionNotice />
      </div>

      <div className="flex flex-col divide-y divide-hairline">
        {roles.map((role) => {
          const metaZh = ROLE_META_ZH[role.id];
          return (
            <article
              className="grid gap-4 py-6 first:pt-0 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]"
              key={role.id}
            >
              <div className="flex flex-col gap-3">
                <h3 className="m-0 text-foreground text-lg leading-heading tracking-heading">
                  {isZh ? metaZh.title : role.id}
                </h3>
                <p className="m-0 text-muted-foreground text-sm leading-snug">
                  {isZh ? metaZh.description : role.description}
                </p>
                <dl className="m-0 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <dt className="text-muted-foreground">{t("duration", "时长")}</dt>
                    <dd className="m-0">
                      <Chip>{show(role.duration, isZh)}</Chip>
                    </dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <dt className="text-muted-foreground">{t("distance", "位移")}</dt>
                    <dd className="m-0">
                      <Chip>{show(role.distance, isZh)}</Chip>
                    </dd>
                  </div>
                  {role.scale ? (
                    <div className="flex items-center gap-1.5">
                      <dt className="text-muted-foreground">{t("scale", "缩放")}</dt>
                      <dd className="m-0">
                        <Chip>{show(role.scale, isZh)}</Chip>
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex w-full items-center gap-1.5">
                    <dt className="shrink-0 text-muted-foreground">{t("easing", "缓动")}</dt>
                    <dd className="m-0 min-w-0 truncate">
                      <Chip>{show(role.easing, isZh)}</Chip>
                    </dd>
                  </div>
                </dl>
                <code className="font-mono text-2xs text-muted-foreground">
                  --motion-{role.id}-duration / -easing / -distance
                </code>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <RoleStage
                  autoplay={!osReduced}
                  nonce={nonce}
                  reduced={false}
                  role={role}
                  speed={speed}
                />
                <RoleStage autoplay nonce={nonce} reduced role={role} speed={speed} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
