/**
 * Presentation primitives for the token and foundation pages.
 *
 * Semantic-token-only: every surface, border, ink, and shadow on these pages
 * comes from the same utilities (`bg-card`, `text-muted-foreground`, `border-border`)
 * that product screens consume.
 */

import { Tooltip, TooltipContent, TooltipTrigger } from "@nebutra/ui/primitives";
import type { ReactNode } from "react";
import { LocaleText } from "@/components/locale-provider";

export const BAND = "-mx-4 px-4 md:-mx-8 md:px-8 lg:-mx-12 lg:px-12";

export function PageHeader({
  eyebrow,
  title,
  titleZh,
  actions,
  children,
}: {
  eyebrow: string;
  title: string;
  titleZh?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className={`${BAND} pt-12 pb-10 lg:pt-14`} data-eyebrow={eyebrow}>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <h1 className="m-0 text-4xl text-foreground leading-heading tracking-display">
          {titleZh ? <LocaleText en={title} zh={titleZh} /> : title}
        </h1>
        {actions ? <div className="flex items-center gap-2 pt-2">{actions}</div> : null}
      </div>
      {children ? (
        <div className="mt-4 max-w-2xl space-y-3 text-base text-neutral-11 leading-relaxed sm:text-lg [&_p]:m-0">
          {children}
        </div>
      ) : null}
    </header>
  );
}

export function sectionId(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function Section({
  title,
  titleZh,
  note,
  actions,
  children,
}: {
  title: string;
  titleZh?: string;
  note?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const id = sectionId(title);
  return (
    <section className={`${BAND} scroll-mt-20 border-hairline border-t py-11`} id={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2
          className="m-0 text-2xl text-foreground leading-heading tracking-heading"
          id={`${id}-heading`}
        >
          {titleZh ? <LocaleText en={title} zh={titleZh} /> : title}
        </h2>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
      {note ? (
        <div className="mt-2.5 mb-7 max-w-2xl space-y-2 text-neutral-11 text-sm leading-relaxed sm:text-base [&_p]:m-0">
          {note}
        </div>
      ) : (
        <div className="mb-7" />
      )}
      {children}
    </section>
  );
}

export function Panel({
  children,
  className = "",
  tone = "card",
}: {
  children: ReactNode;
  className?: string;
  tone?: "card" | "muted";
}) {
  const background = tone === "card" ? "bg-card" : "bg-background";
  return (
    <div className={`rounded-lg border border-hairline ${background} p-6 ${className}`}>
      {children}
    </div>
  );
}

export function Mono({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <code className={`font-mono text-foreground/90 text-xs tabular-nums ${className}`}>
      {children}
    </code>
  );
}

export function VarName({ name }: { name: string | null }) {
  if (name === null) {
    return (
      <span className="font-mono text-muted-foreground text-xs italic">
        <LocaleText en="not emitted" zh="未导出变量" />
      </span>
    );
  }
  return <Mono>--{name}</Mono>;
}

type ChipTone = "neutral" | "pass" | "warn" | "fail" | "accent";

const CHIP_TONE: Record<ChipTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  accent: "bg-secondary text-secondary-foreground",
  pass: "bg-success/12 text-success-strong",
  warn: "bg-warning/14 text-warning-strong",
  fail: "bg-destructive/12 text-destructive-strong",
};

export function Chip({
  tone = "neutral",
  children,
  title,
}: {
  tone?: ChipTone;
  children: ReactNode;
  title?: string;
}) {
  const pill = (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-1.5 py-0.5 font-medium font-mono text-2xs tabular-nums ${CHIP_TONE[tone]}`}
    >
      {children}
    </span>
  );
  if (!title) return pill;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{pill}</TooltipTrigger>
      <TooltipContent className="text-xs">{title}</TooltipContent>
    </Tooltip>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-2 overflow-x-auto px-2">
      <table className="w-full min-w-[38rem] border-collapse text-start text-ui">{children}</table>
    </div>
  );
}

export function Th({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={`border-hairline border-b py-2.5 ps-3 font-medium text-muted-foreground text-xs first:ps-0 ${className}`}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className = "",
  colSpan,
}: {
  children: ReactNode;
  className?: string;
  colSpan?: number;
}) {
  return (
    <td colSpan={colSpan} className={`py-3 ps-3 align-middle first:ps-0 ${className}`}>
      {children}
    </td>
  );
}

export function Tr({ children, index: _index }: { children: ReactNode; index: number }) {
  return <tr className="border-hairline border-b last:border-b-0">{children}</tr>;
}

export function ModeFrame({
  mode,
  children,
  className = "",
}: {
  mode: "light" | "dark";
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`${mode === "dark" ? "dark" : ""} rounded-lg border border-hairline bg-card p-5 text-foreground sm:p-6 ${className}`}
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

export function BothModes({ render }: { render: (mode: "light" | "dark") => ReactNode }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ModeFrame mode="light">{render("light")}</ModeFrame>
      <ModeFrame mode="dark">{render("dark")}</ModeFrame>
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 max-w-2xl rounded-lg border border-hairline bg-card px-4 py-3 text-neutral-11 text-sm leading-relaxed">
      {children}
    </p>
  );
}
