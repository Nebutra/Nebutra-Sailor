"use client";

import { Badge, Button } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import {
  MotionControls,
  ReducedMotionNotice,
  type Speed,
  slowFactor,
  slowStyle,
  usePlayback,
  usePrefersReducedMotion,
  useSeen,
} from "@/components/motion-kit";
import { parseMs, type RoleFrameId, roleFrames, roleTransition } from "@/lib/motion/role-frames";

const ROWS = [
  { id: "invite", en: "Invite sent", zh: "已发送成员邀请" },
  { id: "role", en: "Role assigned", zh: "已分配工作区角色" },
  { id: "access", en: "Access granted", zh: "已授予访问权限" },
] as const;

/** A role's frame, as an inline style: pose, transition, and an optional stagger step. */
function pose(
  id: RoleFrameId,
  reduced: boolean,
  on: boolean,
  options: { step?: number; side?: "subject" | "partner" } = {},
): React.CSSProperties {
  const frames = roleFrames(id, reduced);
  const frame = options.side === "partner" ? (frames.partner ?? frames.subject) : frames.subject;
  return {
    ...(on ? frame.active : frame.rest),
    transition: roleTransition(id, frames.property),
    transitionDelay: `calc(var(--stagger-normal) * ${options.step ?? 0} * var(--slow))`,
  };
}

function Scene({
  reduced,
  on,
  pressed,
  title,
  caption,
  isZh,
}: {
  reduced: boolean;
  on: boolean;
  pressed: boolean;
  title: string;
  caption: string;
  isZh: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <span
          className={cn(
            "font-medium text-2xs text-foreground",
            !isZh && "uppercase tracking-label",
          )}
        >
          {title}
        </span>
        <span className="text-neutral-11 text-xs">{caption}</span>
      </div>
      <div className="flex min-h-72 flex-col gap-3 overflow-hidden rounded-[var(--radius-lg)] border border-hairline bg-muted/30 p-4">
        <div className="flex items-center justify-between gap-3" style={pose("enter", reduced, on)}>
          <span className="font-medium text-foreground text-sm">
            {isZh ? "团队访问权限" : "Team access"}
          </span>
          <span className="relative inline-flex">
            <span style={pose("swap", reduced, on)}>
              <Badge variant="outline">{isZh ? "待生效" : "Pending"}</Badge>
            </span>
            <span
              className="absolute inset-0 flex items-center justify-center"
              style={pose("swap", reduced, on, { side: "partner" })}
            >
              <Badge>{isZh ? "已启用" : "Active"}</Badge>
            </span>
          </span>
        </div>
        {ROWS.map((row, index) => (
          <div
            className="flex h-9 items-center rounded-[var(--radius-md)] border border-hairline bg-background px-3 text-foreground text-sm"
            key={row.id}
            style={pose("enter", reduced, on, { step: index + 1 })}
          >
            {isZh ? row.zh : row.en}
          </div>
        ))}
        <div className="mt-auto flex justify-end">
          <span style={pose("press", reduced, pressed)}>
            <Button className="shrink-0 whitespace-nowrap" size="sm" tabIndex={-1} type="button">
              {isZh ? "确认变更" : "Confirm"}
            </Button>
          </span>
        </div>
      </div>
    </div>
  );
}

export function MotionReducedCompare({ pressDuration }: { pressDuration: string }) {
  const { isZh, t } = useDesignLocale();
  const [speed, setSpeed] = React.useState<Speed>(1);
  const [nonce, setNonce] = React.useState(0);
  const osReduced = usePrefersReducedMotion();
  const [ref, seen] = useSeen<HTMLDivElement>();
  const on = usePlayback(nonce, seen && (!osReduced || nonce > 0));

  const [pressed, setPressed] = React.useState(false);
  const holdMs = parseMs(pressDuration) * slowFactor(speed) + 450;
  React.useEffect(() => {
    setPressed(on);
    if (!on) return;
    const id = window.setTimeout(() => setPressed(false), holdMs);
    return () => window.clearTimeout(id);
  }, [on, holdMs]);

  return (
    <div className="flex flex-col gap-5" ref={ref} style={slowStyle(speed)}>
      <ReducedMotionNotice />
      <MotionControls
        onReplay={() => setNonce((n) => n + 1)}
        onSpeedChange={setSpeed}
        speed={speed}
      />
      <div className="grid gap-6 md:grid-cols-2">
        <Scene
          caption={t(
            "Opacity, spatial travel, and press scale on the role tokens.",
            "基于角色令牌驱动透明度、空间位移与按压缩放。",
          )}
          isZh={isZh}
          on={on}
          pressed={pressed}
          reduced={false}
          title={t("Full motion", "完整动效")}
        />
        <Scene
          caption={t(
            "Opacity transitions only — zero translation, zero scale.",
            "仅保留透明度渐变——零位移、零缩放。",
          )}
          isZh={isZh}
          on={on}
          pressed={pressed}
          reduced
          title={t("Reduced motion", "减弱动态")}
        />
      </div>
    </div>
  );
}
