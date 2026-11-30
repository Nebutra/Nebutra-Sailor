"use client";

import type { AdminResource } from "@nebutra/contracts/admin";
import { CrossSmall, MagnifyingGlass } from "@nebutra/icons";
import {
  Input,
  Skeleton,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cellText, relativeTime, statusTone } from "@/lib/format";
import { Pill, StatusDot, StatusPill } from "./status-dot";

type Row = Record<string, unknown>;
type Column = AdminResource["columns"][number];

function Cell({ column, row, now }: { column: Column; row: Row; now: number }) {
  const value = row[column.key];
  const text = cellText(column, value, now);

  if (text === "—") {
    return <span className="text-muted-foreground">—</span>;
  }

  switch (column.kind) {
    case "status": {
      const tone = statusTone(value);
      return (
        <span className="inline-flex items-center gap-2">
          <StatusDot tone={tone} />
          <span>{text}</span>
        </span>
      );
    }
    case "badge":
      return statusTone(value) === "unknown" ? <Pill>{text}</Pill> : <StatusPill value={text} />;
    case "mono":
      return <span className="font-mono text-xs">{text}</span>;
    case "number":
      return <span className="tabular-nums">{text}</span>;
    case "time":
      return typeof value === "string" && value.length > 0 ? (
        <Tooltip>
          <TooltipTrigger
            type="button"
            className="cursor-default rounded-xs text-muted-foreground tabular-nums underline decoration-dotted decoration-muted-foreground/40 underline-offset-4"
          >
            {text}
          </TooltipTrigger>
          <TooltipContent>{value}</TooltipContent>
        </Tooltip>
      ) : (
        <span className="text-muted-foreground tabular-nums">{text}</span>
      );
    case "link":
      return typeof value === "string" && value.startsWith("http") ? (
        <a
          href={value}
          className="underline-offset-4 transition-colors duration-micro ease-out hover:text-primary hover:underline"
          target="_blank"
          rel="noreferrer"
        >
          {text}
        </a>
      ) : (
        <span>{text}</span>
      );
    default:
      return <span>{text}</span>;
  }
}

export function ResourceTableSkeleton({
  columns,
  rows = 4,
}: {
  columns: readonly Column[];
  rows?: number | undefined;
}) {
  return (
    <div className="flex flex-col" aria-busy="true">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-border border-b bg-muted/30 px-3 py-2">
        <Skeleton className="h-7 w-48 rounded-md" />
        <Skeleton className="h-4 w-24 rounded-sm" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur-sm">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    "h-9 whitespace-nowrap border-border border-b px-3 text-start font-medium text-muted-foreground text-xs leading-4",
                    column.align === "end" && "text-end",
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, rowIndex) => (
              <tr
                key={`skeleton-row-${String(rowIndex)}`}
                className="border-border border-b last:border-b-0"
              >
                {columns.map((column) => (
                  <td key={column.key} className="h-11 px-3 align-middle">
                    <Skeleton
                      className={cn("h-4 w-24 rounded-sm", column.align === "end" && "ms-auto")}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ResourceTableClient({
  resourceId,
  resourceLabel,
  resourceKey,
  columns,
  items,
  total,
  probedAt,
  error,
  now,
}: {
  resourceId: string;
  resourceLabel: string;
  resourceKey: string;
  columns: readonly Column[];
  items: readonly Row[];
  total: number;
  probedAt?: string | undefined;
  error: { code: string; message: string } | null;
  now: number;
}) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const scope = params.get("scope");
    const seeded = params.get("q") ?? "";
    if (seeded && (!scope || scope === resourceId)) {
      setQuery(seeded);
    }
  }, [resourceId]);

  const updateQuery = useCallback(
    (next: string) => {
      setQuery(next);
      const url = new URL(window.location.href);
      const trimmed = next.trim();
      if (trimmed) {
        url.searchParams.set("q", next);
        url.searchParams.set("scope", resourceId);
      } else if (!url.searchParams.get("scope") || url.searchParams.get("scope") === resourceId) {
        url.searchParams.delete("q");
        url.searchParams.delete("scope");
      }
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    },
    [resourceId],
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    if (!normalizedQuery) return items;
    return items.filter((row) =>
      columns.some((col) => {
        const raw = row[col.key];
        const formatted = cellText(col, raw, now).toLowerCase();
        if (formatted !== "—" && formatted.includes(normalizedQuery)) return true;
        if (typeof raw === "string" && raw.toLowerCase().includes(normalizedQuery)) return true;
        if (typeof raw === "number" && String(raw).includes(normalizedQuery)) return true;
        return false;
      }),
    );
  }, [columns, items, normalizedQuery, now]);

  const filterDisabled = Boolean(error) || items.length === 0;

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-border border-b bg-muted/30 px-3 py-2 text-muted-foreground text-xs">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <MagnifyingGlass
              aria-hidden="true"
              className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="text"
              inputMode="search"
              autoComplete="off"
              spellCheck={false}
              aria-label={`Filter ${resourceLabel}`}
              placeholder={`Filter ${resourceLabel.toLowerCase()}…`}
              value={query}
              onChange={(e) => updateQuery(e.target.value)}
              disabled={filterDisabled}
              className="h-7 ps-8 pe-7 text-xs"
            />
            {query.length > 0 ? (
              <button
                type="button"
                aria-label="Reset filter"
                onClick={() => updateQuery("")}
                className="absolute end-1.5 top-1/2 inline-flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors duration-micro ease-out after:absolute after:-inset-1 after:content-[''] hover:bg-muted hover:text-foreground"
              >
                <CrossSmall aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-3 tabular-nums">
            <span>{error ? "list failed" : `${filteredItems.length} of ${total}`}</span>
            {probedAt ? (
              <Tooltip>
                <TooltipTrigger
                  type="button"
                  className="cursor-default rounded-xs tabular-nums underline decoration-dotted decoration-muted-foreground/40 underline-offset-4"
                >
                  probed {relativeTime(probedAt, now)}
                </TooltipTrigger>
                <TooltipContent>{probedAt}</TooltipContent>
              </Tooltip>
            ) : null}
          </div>
        </div>

        <div className="max-h-[32rem] overflow-auto">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur-sm">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    className={cn(
                      "h-9 whitespace-nowrap border-border border-b px-3 text-start font-medium text-muted-foreground text-xs leading-4",
                      column.align === "end" && "text-end",
                    )}
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {error ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-3 py-5 text-destructive-strong text-xs"
                  >
                    <span className="inline-flex items-center gap-2">
                      <StatusDot tone="bad" />
                      <span className="font-mono">{error.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{error.message}</span>
                    </span>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-3 py-6 text-muted-foreground text-xs">
                    {resourceLabel}: nothing listed.
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-3 py-6 text-center text-muted-foreground text-xs"
                  >
                    <span>No matching records</span>
                    <span aria-hidden="true" className="mx-1.5">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuery("")}
                      className="font-medium text-foreground underline underline-offset-4 transition-colors duration-micro ease-out hover:text-primary"
                    >
                      Reset filter
                    </button>
                  </td>
                </tr>
              ) : (
                filteredItems.map((row, index) => (
                  <tr
                    key={String(row[resourceKey] ?? index)}
                    className="border-border border-b transition-colors duration-micro ease-out last:border-b-0 hover:bg-muted/40"
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          "h-11 overflow-hidden text-ellipsis whitespace-nowrap px-3 align-middle leading-5",
                          column.align === "end" && "text-end",
                        )}
                      >
                        <Cell column={column} row={row} now={now} />
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </TooltipProvider>
  );
}
