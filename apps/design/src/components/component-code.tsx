"use client";

/**
 * A copyable code block, and the compact import/install command bar at the top of a page.
 *
 * Deliberately unhighlighted: a component page has dozens of snippets and a
 * colourful one in every section turns the page into a code editor. Mono,
 * hairline, one copy affordance.
 *
 * Both share one frame (`CodeFrame`): a single hairline card whose rows are
 * separated by hairlines inside it, never boxes inside boxes.
 */

import { CopyButton } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { Segmented } from "./segmented";

/** The one frame for code on this site. */
function CodeFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string | undefined;
}) {
  return (
    <figure
      className={cn(
        "m-0 overflow-hidden rounded-lg border border-hairline bg-card shadow-xs",
        className,
      )}
    >
      {children}
    </figure>
  );
}

/** A row's caption bar: a quiet label on the left, controls on the right. */
const BAR = "flex min-h-9 items-center justify-between gap-3 bg-muted/40 px-3 py-1";
const LABEL = "font-medium text-muted-foreground text-xs";

/**
 * Press feedback for the copy buttons. CopyButton appends its own
 * `transition-colors` after Button's list and the merge keeps the later one, so
 * the 0.97 press would snap; restating the list with `transform` keeps it eased.
 */
const PRESS =
  "transition-[background-color,border-color,box-shadow,color,outline-color,transform,scale] duration-micro ease-out active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100 motion-reduce:transition-none";

export function CodeBlock({
  code,
  label,
  className,
  bare = false,
}: {
  code: string;
  /** Names what the block is, for assistive tech and the visible caption. */
  label?: string;
  className?: string;
  /** Drop the frame: the block sits inside a container that already draws one. */
  bare?: boolean;
}) {
  const { t } = useDesignLocale();
  const body = (
    <>
      <div className={cn(BAR, "border-hairline border-b")}>
        <figcaption className={LABEL}>{label ?? t("Code", "代码")}</figcaption>
        <CopyButton
          className={cn("text-muted-foreground", PRESS)}
          showToast={false}
          tooltipText={t("Copy code", "复制代码")}
          value={code}
        />
      </div>
      <pre className="m-0 overflow-x-auto px-4 py-3 font-mono text-foreground text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </>
  );

  return bare ? (
    <figure className={cn("m-0 min-w-0", className)}>{body}</figure>
  ) : (
    <CodeFrame className={className}>{body}</CodeFrame>
  );
}

const MANAGERS = [
  { id: "pnpm", command: "pnpm add @nebutra/ui" },
  { id: "npm", command: "npm install @nebutra/ui" },
  { id: "yarn", command: "yarn add @nebutra/ui" },
] as const;

type Manager = (typeof MANAGERS)[number]["id"];
const MANAGER_IDS = MANAGERS.map((m) => m.id);

/**
 * Compact studio bar at the top of a component page: canonical import on top,
 * package-manager install switch and optional AI spec actions in a single
 * hairline utility strip below.
 */
export function InstallCard({
  importLine,
  actions,
}: {
  importLine: string;
  actions?: React.ReactNode | undefined;
}) {
  const { t } = useDesignLocale();
  const [manager, setManager] = React.useState<Manager>("pnpm");
  const command = MANAGERS.find((m) => m.id === manager)?.command ?? MANAGERS[0].command;

  return (
    <CodeFrame>
      <div className="flex items-center justify-between gap-3 px-3.5 py-2">
        <code className="min-w-0 overflow-x-auto whitespace-nowrap font-mono text-foreground text-xs sm:text-ui">
          {importLine}
        </code>
        <CopyButton
          className={cn("shrink-0 text-muted-foreground", PRESS)}
          showToast={false}
          tooltipText={t("Copy import", "复制导入语句")}
          value={importLine}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-hairline border-t bg-muted/30 px-3 py-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Segmented
            label={t("Package manager", "包管理器")}
            onValueChange={setManager}
            options={MANAGER_IDS}
            value={manager}
          />
          <code className="min-w-0 truncate font-mono text-muted-foreground text-xs">
            {command}
          </code>
          <CopyButton
            className={cn("shrink-0 text-muted-foreground", PRESS)}
            showToast={false}
            tooltipText={t("Copy install command", "复制安装命令")}
            value={command}
          />
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-1.5">{actions}</div> : null}
      </div>
    </CodeFrame>
  );
}
