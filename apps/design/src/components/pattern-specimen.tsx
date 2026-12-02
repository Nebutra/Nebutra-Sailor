"use client";

import { Badge, Button, Tabs } from "@nebutra/ui/primitives";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import {
  EmptyStateSpecimens,
  FormSpecimens,
  LayoutSpecimens,
  ModalitySpecimens,
  NavigationSpecimens,
  TableSpecimens,
} from "@/components/pattern-specimens";

const SERIES_7D = [
  { day: "Mon", total: 68, cached: 52 },
  { day: "Tue", total: 74, cached: 59 },
  { day: "Wed", total: 82, cached: 67 },
  { day: "Thu", total: 79, cached: 64 },
  { day: "Fri", total: 94, cached: 78 },
  { day: "Sat", total: 61, cached: 50 },
  { day: "Sun", total: 65, cached: 54 },
] as const;

const SERIES_30D = [
  { day: "W1", total: 71, cached: 55 },
  { day: "W2", total: 78, cached: 62 },
  { day: "W3", total: 86, cached: 71 },
  { day: "W4", total: 93, cached: 79 },
  { day: "W5", total: 89, cached: 76 },
  { day: "W6", total: 96, cached: 83 },
  { day: "W7", total: 99, cached: 87 },
] as const;

function ChartSpecimens() {
  const { t } = useDesignLocale();
  const [range, setRange] = React.useState<"7d" | "30d">("7d");
  const [hoveredIndex, setHoveredIndex] = React.useState<number>(4);
  const data = range === "7d" ? SERIES_7D : SERIES_30D;
  const activePoint = data[hoveredIndex] ?? data[0];

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground text-sm">
              {t("Edge throughput & cache hit", "边缘吞吐量与缓存命中")}
            </span>
            <Badge className="tabular-nums" size="sm" variant="green-subtle">
              {Math.round((activePoint.cached / activePoint.total) * 100)}% hit
            </Badge>
          </div>
          <p className="m-0 mt-1 font-mono text-muted-foreground text-xs tabular-nums">
            {activePoint.day} · {activePoint.total}k req/s · {activePoint.cached}k cached
          </p>
        </div>

        <Tabs
          aria-label={t("Time range", "时间范围")}
          selected={range}
          setSelected={(val) => setRange(val as "7d" | "30d")}
          size="sm"
          tabs={[
            { title: "7d", value: "7d" },
            { title: "30d", value: "30d" },
          ]}
        />
      </div>

      <div className="mt-6 grid h-40 grid-cols-7 items-end gap-3 border-border border-b pb-2">
        {data.map((point, index) => {
          const isSelected = index === hoveredIndex;
          return (
            <Button
              aria-label={`${point.day}: ${point.total}k requests`}
              className="group flex h-full w-full flex-col items-center justify-end gap-1.5 p-0 hover:bg-transparent"
              key={point.day}
              onClick={() => setHoveredIndex(index)}
              onMouseEnter={() => setHoveredIndex(index)}
              variant="ghost"
            >
              <div className="relative flex h-32 w-full max-w-10 items-end justify-center rounded-t-sm bg-muted/45">
                <div
                  className="w-full rounded-t-sm bg-primary/25 transition-[height,background-color] duration-flow ease-out group-hover:bg-primary/35"
                  style={{ height: `${point.total}%` }}
                />
                <div
                  className={`absolute inset-x-0 bottom-0 rounded-t-sm transition-[height,opacity] duration-flow ease-out ${
                    isSelected ? "bg-primary opacity-100" : "bg-primary/75 opacity-85"
                  }`}
                  style={{ height: `${point.cached}%` }}
                />
              </div>
            </Button>
          );
        })}
      </div>

      <div className="mt-2 grid grid-cols-7 gap-3 text-center">
        {data.map((point, index) => (
          <span
            className={`font-mono text-2xs tabular-nums ${
              index === hoveredIndex ? "font-medium text-foreground" : "text-muted-foreground"
            }`}
            key={point.day}
          >
            {point.day}
          </span>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 text-muted-foreground text-xs">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-xs bg-primary" />
          {t("Edge cache hit", "边缘缓存命中")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-xs bg-primary/30" />
          {t("Total requests", "总请求量")}
        </span>
      </div>
    </div>
  );
}

const SPECIMENS: Record<string, React.ReactNode> = {
  modality: <ModalitySpecimens />,
  "empty-states": <EmptyStateSpecimens />,
  forms: <FormSpecimens />,
  tables: <TableSpecimens />,
  navigation: <NavigationSpecimens />,
  layout: <LayoutSpecimens />,
  charts: <ChartSpecimens />,
};

export function PatternSpecimen({ slug }: { slug: string }) {
  const specimen = SPECIMENS[slug];
  if (specimen) return <>{specimen}</>;
  return null;
}
