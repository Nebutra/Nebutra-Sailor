"use client";
// @primitive-exempt: the whole list row is the click target inside a Card; a Button would add chrome to the behaviour being demonstrated.

import { brand } from "@nebutra/brand/metadata";
import {
  Button,
  Card,
  CommandMenu,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  toast,
} from "@nebutra/ui/primitives";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { usePrefersReducedMotion } from "@/components/motion-kit";
import { readToken, readTokenMs } from "@/components/motion-playhead";

function Entry({
  title,
  tokens,
  children,
  demo,
}: {
  title: string;
  tokens: React.ReactNode;
  children?: React.ReactNode;
  demo: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-[var(--radius-lg)] border border-hairline bg-background/50 p-5">
      <div className="flex flex-col gap-1.5">
        <h3 className="m-0 text-base text-foreground leading-heading tracking-heading">{title}</h3>
        <p className="m-0 text-neutral-11 text-sm leading-relaxed">{tokens}</p>
        {children}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-1">{demo}</div>
    </div>
  );
}

function Token({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded-[var(--radius-sm)] bg-muted px-1 py-0.5 font-mono text-2xs text-foreground">
      {children}
    </code>
  );
}

function DialogDemo() {
  const { t } = useDesignLocale();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="shrink-0 whitespace-nowrap" type="button" variant="outline">
          {t("Open dialog", "打开对话框")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Rotate signing key?", "确认轮换签名密钥？")}</DialogTitle>
          <DialogDescription>
            {t(
              "Existing webhook endpoints remain valid for 24 hours during dual-key grace period.",
              "现有 Webhook 终端将在 24 小时双密钥宽限期内继续有效，随后自动失效。",
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="ghost">
              {t("Cancel", "取消")}
            </Button>
          </DialogClose>
          <DialogClose asChild>
            <Button type="button">{t("Rotate key", "确认轮换")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ToastDemo() {
  const { isZh, t } = useDesignLocale();
  const count = React.useRef(0);
  const push = () => {
    count.current += 1;
    if (isZh) {
      toast(`部署 #${count.current} 已完成`, { description: "生产边缘节点已同步生效" });
    } else {
      toast(`Deploy #${count.current} finished`, { description: "Edge nodes updated cleanly" });
    }
  };
  return (
    <>
      <Button className="shrink-0 whitespace-nowrap" onClick={push} type="button" variant="outline">
        {t("Push toast", "推送单条通知")}
      </Button>
      <Button
        className="shrink-0 whitespace-nowrap"
        onClick={() => {
          push();
          push();
          push();
        }}
        type="button"
        variant="outline"
      >
        {t("Push three", "连发三条堆栈")}
      </Button>
      <Button
        className="shrink-0 whitespace-nowrap"
        onClick={() => toast.dismiss()}
        type="button"
        variant="ghost"
      >
        {t("Clear", "清空")}
      </Button>
    </>
  );
}

const COMMANDS = [
  {
    id: "navigate",
    headingEn: "Navigate",
    headingZh: "页面跳转",
    items: [
      { id: "tokens", en: "Go to tokens", zh: "前往设计令牌" },
      { id: "components", en: "Go to components", zh: "前往组件文档" },
      { id: "icons", en: "Go to icons", zh: "前往图标库" },
    ],
  },
  {
    id: "theme",
    headingEn: "Appearance",
    headingZh: "外观模式",
    items: [
      { id: "light", en: "Switch to light mode", zh: "切换为亮色模式" },
      { id: "dark", en: "Switch to dark mode", zh: "切换为暗色模式" },
    ],
  },
] as const;

function PaletteDemo() {
  const { isZh, t } = useDesignLocale();
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button
        className="shrink-0 whitespace-nowrap"
        onClick={() => setOpen(true)}
        type="button"
        variant="outline"
      >
        {t("Open command menu", "唤起命令面板")}
      </Button>
      <CommandMenu.Root
        description={t("Search commands and run actions.", "搜索命令并立即执行操作。")}
        open={open}
        setOpen={setOpen}
      >
        <CommandMenu.Input placeholder={t("Type a command or search…", "输入命令或搜索关键词…")} />
        <CommandMenu.List>
          <CommandMenu.Empty>{t("No matching commands.", "未找到匹配的命令。")}</CommandMenu.Empty>
          {COMMANDS.map((group) => (
            <CommandMenu.Group heading={isZh ? group.headingZh : group.headingEn} key={group.id}>
              {group.items.map((item) => {
                const label = isZh ? item.zh : item.en;
                return (
                  <CommandMenu.Item callback={() => setOpen(false)} key={item.id} value={label}>
                    {label}
                  </CommandMenu.Item>
                );
              })}
            </CommandMenu.Group>
          ))}
        </CommandMenu.List>
      </CommandMenu.Root>
    </>
  );
}

const ITEMS = [
  { id: "tokens", en: "Tokens", zh: "设计令牌 (Tokens)" },
  { id: "components", en: "Components", zh: "核心组件 (Components)" },
  { id: "patterns", en: "Patterns", zh: "交互模式 (Patterns)" },
  { id: "motion", en: "Motion", zh: "动效物理 (Motion)" },
  { id: "icons", en: "Icons", zh: "矢量图标 (Icons)" },
] as const;

type ItemId = (typeof ITEMS)[number]["id"];

function shuffled<T>(list: readonly T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

/**
 * FLIP: First (measure), Last (reorder), Invert (offset back), Play (release).
 */
function ReorderDemo() {
  const { isZh, t } = useDesignLocale();
  const [order, setOrder] = React.useState<ItemId[]>(() => ITEMS.map((item) => item.id));
  const reduced = usePrefersReducedMotion();
  const nodes = React.useRef(new Map<string, HTMLElement>());
  const before = React.useRef<Map<string, number> | null>(null);
  const running = React.useRef<Animation[]>([]);

  const reorder = (next: ItemId[]) => {
    before.current = new Map(
      [...nodes.current].map(([key, el]) => [key, el.getBoundingClientRect().top]),
    );
    setOrder(next);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new order triggers the play step
  React.useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    if (!from) return;
    for (const animation of running.current) animation.cancel();
    running.current = [];
    if (reduced) return;
    const duration = readTokenMs("--spring-smooth-duration");
    const easing = readToken("--spring-smooth-easing");
    for (const [key, el] of nodes.current) {
      const previous = from.get(key);
      if (previous === undefined) continue;
      const delta = previous - el.getBoundingClientRect().top;
      if (Math.abs(delta) < 1) continue;
      running.current.push(
        el.animate([{ transform: `translateY(${delta}px)` }, { transform: "none" }], {
          duration,
          easing,
        }),
      );
    }
  }, [order, reduced]);

  return (
    <div className="flex w-full flex-col gap-3">
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {order.map((id) => {
          const meta = ITEMS.find((entry) => entry.id === id);
          return (
            <li
              key={id}
              ref={(el) => {
                if (el) nodes.current.set(id, el);
                else nodes.current.delete(id);
              }}
            >
              <Card className="overflow-hidden border-hairline" interactive variant="outline">
                <button
                  className="w-full px-3 py-2 text-start text-foreground text-sm"
                  onClick={() => reorder([id, ...order.filter((other) => other !== id)])}
                  type="button"
                >
                  {isZh ? meta?.zh : meta?.en}
                </button>
              </Card>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          className="shrink-0 whitespace-nowrap"
          onClick={() => reorder(shuffled(order))}
          size="sm"
          type="button"
          variant="outline"
        >
          {t("Shuffle", "随机打乱")}
        </Button>
        <Button
          className="shrink-0 whitespace-nowrap"
          onClick={() => reorder([...order].reverse())}
          size="sm"
          type="button"
          variant="outline"
        >
          {t("Reverse", "倒序重排")}
        </Button>
      </div>
    </div>
  );
}

export function MotionGallery() {
  const { isZh, t } = useDesignLocale();

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Entry
        demo={<DialogDemo />}
        title={t("Dialog", "模态对话框")}
        tokens={
          isZh ? (
            <>
              面板以 <Token>--motion-duration-flow</Token> 从 0.95 缩放淡入，关闭时切换至更短的{" "}
              <Token>--motion-duration-micro</Token> 快速退场，遮罩层同步遵循非对称进出节奏。
            </>
          ) : (
            <>
              Asymmetric entrance and exit: scales from 0.95 on{" "}
              <Token>--motion-duration-flow</Token> and dismisses faster on{" "}
              <Token>--motion-duration-micro</Token> alongside the backdrop fade.
            </>
          )
        }
      />
      <Entry
        demo={<ToastDemo />}
        title={t("Toast stack", "通知堆栈")}
        tokens={
          isZh ? (
            <>
              新通知推入时旧卡片向后层叠压缩，悬停自动暂停计时并扇形展开堆栈；{brand.name} 通过{" "}
              <Token>--toast-motion-duration</Token> 与 <Token>--toast-motion-easing</Token>{" "}
              统一驱动时序。
            </>
          ) : (
            <>
              New toasts compress older cards into a depth stack while hover fans them open;{" "}
              {brand.name} binds timing via <Token>--toast-motion-duration</Token> and{" "}
              <Token>--toast-motion-easing</Token>.
            </>
          )
        }
      />
      <Entry
        demo={<ReorderDemo />}
        title={t("List reorder (FLIP)", "列表重排 (FLIP)")}
        tokens={
          isZh ? (
            <>
              基于 Web Animations API 的 FLIP 几何投影，读取 <Token>shared</Token> 角色对应的{" "}
              <Token>--spring-smooth-duration</Token> 与 <Token>--spring-smooth-easing</Token>
              ，连续快速点击亦能从当前视觉位置平滑重定向。
            </>
          ) : (
            <>
              FLIP layout projection on the Web Animations API driven by{" "}
              <Token>--spring-smooth-duration</Token> and <Token>--spring-smooth-easing</Token>.
              Click any row to promote it and retarget mid-transition.
            </>
          )
        }
      />
      <Entry
        demo={<PaletteDemo />}
        title={t("Command palette", "命令面板")}
        tokens={
          isZh ? (
            <>
              高频键盘操作零延迟响应：背景遮罩沿对话框时长轨道柔和过渡，命令输入框在唤起瞬间即刻聚焦就绪，避免高频检索产生等待感。
            </>
          ) : (
            <>
              Zero-latency keyboard surface: the backdrop transitions on the dialog rail while{" "}
              <Token>CommandMenu</Token> mounts immediately for instant keystroke capture.
            </>
          )
        }
      />
    </div>
  );
}
