"use client";

import { Metric, MetricStrip, PageHeader } from "@nebutra/ui/layout";
import {
  Badge,
  Card,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StatusDot,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ToggleGroup,
  ToggleGroupItem,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { type ReactNode, useMemo, useState } from "react";

type Range = "1h" | "24h" | "7d" | "30d";

const RANGES: { id: Range; label: string; bars: number; step: string }[] = [
  { id: "1h", label: "Last hour", bars: 30, step: "2 min" },
  { id: "24h", label: "Last 24 hours", bars: 24, step: "hour" },
  { id: "7d", label: "Last 7 days", bars: 28, step: "6 hours" },
  { id: "30d", label: "Last 30 days", bars: 30, step: "day" },
];

/** Deterministic traffic so the server and the browser draw the same bars. */
function series(range: Range) {
  const spec = RANGES.find((r) => r.id === range) ?? RANGES[1];
  const scale = { "1h": 2.4, "24h": 118, "7d": 710, "30d": 2900 }[range];
  return Array.from({ length: spec?.bars ?? 24 }, (_, i) => {
    const wave = 0.55 + 0.45 * Math.sin((i / (spec?.bars ?? 24)) * Math.PI * 2 - 1.2);
    const jitter = 0.85 + 0.15 * Math.abs(Math.sin(i * 12.9898));
    const ok = Math.round(scale * wave * jitter * 10) / 10;
    const client = Math.round(ok * (0.018 + 0.01 * Math.abs(Math.cos(i * 3.1))) * 10) / 10;
    const server =
      i === Math.round((spec?.bars ?? 24) * 0.15)
        ? Math.round(ok * 0.09 * 10) / 10
        : Math.round(ok * 0.003 * 10) / 10;
    return { i, ok, client, server, total: ok + client + server };
  });
}

const ROUTES = [
  { route: "POST /v1/checkout", requests: 912_400, p95: 388, errors: 0.21 },
  { route: "GET /v1/cart/:id", requests: 744_120, p95: 96, errors: 0.04 },
  { route: "POST /v1/payments/intent", requests: 402_880, p95: 612, errors: 1.18 },
  { route: "GET /v1/products", requests: 371_050, p95: 142, errors: 0.02 },
  { route: "POST /v1/webhooks/stripe", requests: 228_310, p95: 74, errors: 0.33 },
  { route: "GET /v1/orders/:id", requests: 181_600, p95: 210, errors: 0.09 },
];

const REGIONS = [
  { id: "iad1", name: "Washington, D.C.", share: 46, p95: 371 },
  { id: "fra1", name: "Frankfurt", share: 27, p95: 402 },
  { id: "sin1", name: "Singapore", share: 18, p95: 455 },
  { id: "gru1", name: "São Paulo", share: 9, p95: 520 },
];

const ALERTS = [
  {
    id: "al1",
    title: "p95 latency above 600 ms on POST /v1/payments/intent",
    detail: "Started 14:02 · 18 min",
    status: "firing" as const,
  },
  {
    id: "al2",
    title: "5xx rate above 1% in iad1",
    detail: "03:10 to 03:24 · rolled back by Aiko Tanaka",
    status: "resolved" as const,
  },
  {
    id: "al3",
    title: "Cold starts above 400 ms on telemetry-ingest",
    detail: "Yesterday 22:40 · 6 min",
    status: "resolved" as const,
  },
];

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en-US");

/** Traffic, latency, errors and cost over one range, with the routes and regions behind them. */
export function MonitoringPage() {
  const [range, setRange] = useState<Range>("24h");
  const [environment, setEnvironment] = useState("production");
  const bars = useMemo(() => series(range), [range]);
  const spec = RANGES.find((r) => r.id === range);
  const peak = Math.max(...bars.map((b) => b.total));
  const errorPeak = bars.reduce(
    (worst, b) => (b.server > worst.server ? b : worst),
    bars[0] ?? { server: 0, i: 0 },
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-10">
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select onValueChange={(value) => value && setEnvironment(value)} value={environment}>
              <SelectTrigger aria-label="Environment" className="w-36" size="small">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="production">Production</SelectItem>
                <SelectItem value="preview">Preview</SelectItem>
              </SelectContent>
            </Select>
            <ToggleGroup
              aria-label="Time range"
              onValueChange={(value) => {
                if (typeof value === "string" && value) setRange(value as Range);
              }}
              size="sm"
              type="single"
              value={range}
            >
              {RANGES.map((r) => (
                <ToggleGroupItem aria-label={r.label} key={r.id} value={r.id}>
                  {r.id}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        }
        description={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono">checkout-api</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <StatusDot decorative state="READY" />
              Healthy, updated 20 seconds ago
            </span>
          </span>
        }
        title="Monitoring"
      />

      <Card className="overflow-hidden">
        <MetricStrip columns={4}>
          <Metric
            delta={{ value: "+12.4%", tone: "positive" }}
            label="Requests"
            trend={bars.map((b) => b.total)}
            trendLabel={`Requests per ${spec?.step}`}
            value={compact.format(bars.reduce((sum, b) => sum + b.total, 0) * 1000)}
          />
          <Metric
            delta={{ value: "-18 ms", tone: "positive" }}
            label="p95 latency"
            trend={[420, 405, 398, 431, 412, 396, 388, 402, 412]}
            trendLabel="p95 latency"
            unit="ms"
            value="412"
          />
          <Metric
            delta={{ value: "+0.11 pt", tone: "negative" }}
            label="Error rate"
            trend={bars.map((b) => b.server + b.client)}
            trendLabel="Errors"
            unit="%"
            value="0.42"
          />
          <Metric footnote={spec?.label} label="Compute cost" value="$38.20" />
        </MetricStrip>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          action={
            <ul className="flex items-center gap-3 text-muted-foreground text-xs">
              <Legend className="bg-primary" label="2xx" />
              <Legend className="bg-warning" label="4xx" />
              <Legend className="bg-destructive" label="5xx" />
            </ul>
          }
          className="lg:col-span-2"
          title="Requests by status"
        >
          <figure className="m-0 flex flex-col gap-3 p-4">
            <div
              aria-label={`Requests per ${spec?.step}, ${spec?.label?.toLowerCase()}. Peak ${compact.format(peak * 1000)}; the 5xx spike is bar ${errorPeak.i + 1} of ${bars.length}.`}
              className="relative flex h-48 items-end gap-0.5 sm:gap-1"
              role="img"
            >
              {[0.25, 0.5, 0.75, 1].map((line) => (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 border-border border-t border-dashed"
                  key={line}
                  style={{ bottom: `${line * 100}%` }}
                />
              ))}
              {bars.map((bar) => (
                <span
                  aria-hidden="true"
                  className="relative flex min-w-0 flex-1 flex-col-reverse overflow-hidden rounded-t-[var(--radius-xs,2px)]"
                  key={bar.i}
                  style={{ height: `${(bar.total / peak) * 100}%` }}
                >
                  <span className="bg-primary/80" style={{ flexGrow: bar.ok }} />
                  <span className="bg-warning" style={{ flexGrow: bar.client }} />
                  <span className="bg-destructive" style={{ flexGrow: bar.server }} />
                </span>
              ))}
            </div>
            <figcaption className="flex justify-between font-mono text-muted-foreground text-xs">
              <span>{spec?.label}</span>
              <span>Peak {compact.format(peak * 1000)}</span>
              <span>Now</span>
            </figcaption>
          </figure>
        </Panel>

        <Panel title="Alerts">
          <ul className="divide-y divide-border">
            {ALERTS.map((alert) => (
              <li className="flex flex-col gap-1.5 px-4 py-3" key={alert.id}>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-foreground text-sm leading-snug">{alert.title}</p>
                  <Badge
                    className="shrink-0"
                    size="sm"
                    variant={alert.status === "firing" ? "red-subtle" : "gray-subtle"}
                  >
                    {alert.status === "firing" ? "Firing" : "Resolved"}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-xs">{alert.detail}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="Top routes">
          <Table bare>
            <TableHeader>
              <TableRow>
                <TableHead>Route</TableHead>
                <TableHead numeric>Requests</TableHead>
                <TableHead numeric>p95</TableHead>
                <TableHead numeric>Errors</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ROUTES.map((row) => (
                <TableRow key={row.route}>
                  <TableCell className="max-w-64 truncate font-mono text-xs">{row.route}</TableCell>
                  <TableCell numeric className="tabular-nums">
                    {whole.format(row.requests)}
                  </TableCell>
                  <TableCell
                    numeric
                    className={cn("tabular-nums", row.p95 > 600 && "text-warning-strong")}
                  >
                    {row.p95} ms
                  </TableCell>
                  <TableCell
                    numeric
                    className={cn("tabular-nums", row.errors >= 1 && "text-destructive-strong")}
                  >
                    {row.errors.toFixed(2)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>

        <Panel title="Regions">
          <ul className="flex flex-col gap-4 p-4">
            {REGIONS.map((region) => (
              <li className="flex flex-col gap-1.5" key={region.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    <span className="font-mono text-foreground text-xs">{region.id}</span>{" "}
                    <span className="text-muted-foreground">{region.name}</span>
                  </span>
                  <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                    {region.share}% · {region.p95} ms
                  </span>
                </div>
                <Progress
                  aria-label={`${region.name}: ${region.share}% of requests`}
                  size="sm"
                  value={region.share}
                />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={cn("size-2 rounded-[var(--radius-xs,2px)]", className)} />
      {label}
    </li>
  );
}

function Panel({
  title,
  action,
  className,
  children,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("flex min-w-0 flex-col overflow-hidden", className)}>
      <section aria-label={title} className="flex flex-1 flex-col">
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-3 border-border border-b px-4 py-2">
          <h2 className="text-foreground text-sm">{title}</h2>
          {action}
        </header>
        {children}
      </section>
    </Card>
  );
}
