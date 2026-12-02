"use client";

import { ChevronDown } from "@nebutra/icons";
import { Badge, Button, StatusDot } from "@nebutra/ui/primitives";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";

const CYCLE_MS = 2600;
const START_MS = 400;

function useCycle(): boolean {
  const [on, setOn] = React.useState(false);

  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOn(true);
      return;
    }
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      setOn(false);
      window.setTimeout(() => !cancelled && setOn(true), START_MS);
    };
    tick();
    const id = window.setInterval(tick, CYCLE_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  return on;
}

function Carrier({
  token,
  value,
  job,
  children,
}: {
  token: string;
  value: string;
  job: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-hairline bg-card p-5 shadow-ambient-sm">
      <div className="flex items-baseline justify-between gap-3">
        <code className="font-mono text-foreground text-xs">--{token}</code>
        <code className="font-mono text-muted-foreground text-xs tabular-nums">{value}</code>
      </div>
      <div className="flex min-h-[104px] items-center justify-center overflow-hidden">
        {children}
      </div>
      <p className="m-0 text-muted-foreground text-xs leading-snug">{job}</p>
    </div>
  );
}

export function DurationCarriers() {
  const { t } = useDesignLocale();
  const on = useCycle();

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Carrier
        job={t(
          "Micro-feedback: hover, focus, toggle, button press",
          "微反馈轨道：悬停、聚焦、开关切换与按钮按压",
        )}
        token="duration-micro"
        value="100ms"
      >
        <Button
          className="shrink-0 whitespace-nowrap transition-[transform,background-color,box-shadow] ease-out"
          size="sm"
          style={{
            transitionDuration: "var(--duration-micro)",
            transform: on ? "translateY(1px) scale(0.97)" : "none",
          }}
          type="button"
        >
          {t("Deploy", "立即部署")}
        </Button>
      </Carrier>

      <Carrier
        job={t(
          "State flow: modal open, dropdown reveal, tab switch",
          "状态流转轨道：对话框开启、下拉菜单展开与标签切换",
        )}
        token="duration-flow"
        value="200ms"
      >
        <div className="relative w-full max-w-[180px]">
          <div className="flex rounded-[var(--radius-md)] bg-muted p-1 text-xs">
            <span className="relative z-10 flex-1 py-1 text-center text-foreground">
              {t("Overview", "概览")}
            </span>
            <span className="relative z-10 flex-1 py-1 text-center text-muted-foreground">
              {t("Logs", "日志")}
            </span>
            <span
              className="absolute inset-y-1 w-[calc(50%-0.25rem)] rounded-[var(--radius-sm)] bg-card shadow-ambient-sm transition-transform ease-out"
              style={{
                transitionDuration: "var(--duration-flow)",
                transform: on ? "translateX(100%)" : "translateX(0)",
              }}
            />
          </div>
        </div>
      </Carrier>

      <Carrier
        job={t(
          "Content unveil: slide-in, expand, accordion, drawer",
          "内容展开轨道：面板滑入、折叠手风琴与抽屉展开",
        )}
        token="duration-reveal"
        value="300ms"
      >
        <div className="w-full max-w-[200px] overflow-hidden rounded-[var(--radius-md)] border border-hairline bg-muted/40">
          <div className="flex items-center justify-between px-3 py-2 text-foreground text-xs">
            <span>{t("Build settings", "构建设置")}</span>
            <ChevronDown
              className="size-3.5 shrink-0 transition-transform ease-out"
              style={{
                transitionDuration: "var(--duration-reveal)",
                transform: on ? "rotate(180deg)" : "none",
              }}
            />
          </div>
          <div
            className="grid transition-[grid-template-rows] ease-out"
            style={{
              transitionDuration: "var(--duration-reveal)",
              gridTemplateRows: on ? "1fr" : "0fr",
            }}
          >
            <div className="overflow-hidden">
              <div className="px-3 pb-2 text-2xs text-muted-foreground">
                {t(
                  "Framework preset, root directory, install command.",
                  "框架预设、根目录与依赖安装命令。",
                )}
              </div>
            </div>
          </div>
        </div>
      </Carrier>

      <Carrier
        job={t(
          "Hero-grade entrance: landing reveal, large delight moments",
          "舞台叙事轨道：首屏揭幕与大尺寸视觉入场",
        )}
        token="duration-cinematic"
        value="500ms"
      >
        <div
          className="flex w-full max-w-[200px] flex-col gap-2 rounded-[var(--radius-md)] border border-hairline bg-muted/40 p-3 transition-[opacity,transform,filter] ease-out"
          style={{
            transitionDuration: "var(--duration-cinematic)",
            opacity: on ? 1 : 0,
            transform: on ? "none" : "translateY(12px)",
            filter: on ? "none" : "blur(6px)",
          }}
        >
          <div className="flex items-center gap-2">
            <StatusDot label state="READY" />
            <Badge variant="success">{t("live", "运行中")}</Badge>
          </div>
          <span className="text-foreground text-xs">
            {t("edge-service deployed", "边缘服务已上线")}
          </span>
        </div>
      </Carrier>
    </div>
  );
}
