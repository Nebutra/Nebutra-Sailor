import { cn } from "@nebutra/ui/utils";
import type { ReactNode } from "react";

/**
 * The one container the console uses: hairline border, 8 px radius, a
 * 14/20 semibold title row with an optional count and toolbar, and whatever goes below.
 */
export function Panel({
  title,
  count,
  description,
  aside,
  toolbar,
  className,
  children,
}: {
  title: string;
  count?: string | number | undefined;
  description?: string | undefined;
  aside?: ReactNode;
  toolbar?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-border border-b px-4 py-3.5">
        <div className="min-w-0">
          <h2 className="text-sm leading-5">
            {title}
            {count !== undefined && count !== "" ? (
              <span className="ms-2 font-normal text-muted-foreground text-xs tabular-nums">
                {count}
              </span>
            ) : null}
          </h2>
          {description ? (
            <p className="mt-0.5 text-muted-foreground text-xs leading-4 text-pretty">
              {description}
            </p>
          ) : null}
        </div>
        {aside ? <div className="flex shrink-0 flex-wrap items-center gap-2">{aside}</div> : null}
      </div>
      {toolbar ? (
        <div className="border-border border-b bg-muted/30 px-3 py-2">{toolbar}</div>
      ) : null}
      {children}
    </section>
  );
}

export function PageTitle({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string | undefined;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl leading-8 tracking-heading text-balance">{title}</h1>
        {subtitle ? (
          <p className="mt-1 text-muted-foreground text-sm leading-5 tabular-nums text-pretty">
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
