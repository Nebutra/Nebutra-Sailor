"use client";

import {
  ArrowRight,
  GitPullRequest,
  LogoAstro,
  LogoNext,
  LogoNode,
  LogoPython,
  LogoReact,
  Plus,
  UserPlus,
  Warning,
} from "@nebutra/icons";
import { Metric, MetricStrip, PageHeader } from "@nebutra/ui/layout";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  type DeploymentState,
  Progress,
  StatusDot,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import type { ComponentType, ReactNode } from "react";

type Icon = ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;

const ATTENTION: {
  id: string;
  icon: Icon;
  tone: string;
  title: string;
  detail: string;
  time: string;
  action: string;
  href: string;
}[] = [
  {
    id: "review",
    icon: GitPullRequest,
    tone: "bg-primary/10 text-primary",
    title: "Tomás asked you to approve a production promote",
    detail: "checkout-api · main · 4f2a9c1",
    time: "12 min ago",
    action: "Review",
    href: "/deployments/dpl_8Kq2",
  },
  {
    id: "failed",
    icon: Warning,
    tone: "bg-destructive/10 text-destructive-strong",
    title: "Preview build failed on marketing-site",
    detail: "feat/pricing-v3 · Type error in pricing-table.tsx",
    time: "18 min ago",
    action: "Open logs",
    href: "/deployments/dpl_7Hn4",
  },
  {
    id: "invite",
    icon: UserPlus,
    tone: "bg-muted text-foreground",
    title: "Priya Nair is waiting to join",
    detail: "Invited as Developer by Jonas Weber",
    time: "2 days ago",
    action: "Approve",
    href: "/settings/members",
  },
];

const PROJECTS: {
  id: string;
  name: string;
  icon: Icon;
  domain: string;
  state: DeploymentState;
  when: string;
  branch: string;
}[] = [
  {
    id: "checkout-api",
    name: "checkout-api",
    icon: LogoNode,
    domain: "api.acme.com",
    state: "READY",
    when: "3m ago",
    branch: "main",
  },
  {
    id: "fleet-console",
    name: "fleet-console",
    icon: LogoReact,
    domain: "fleet.acme.com",
    state: "BUILDING",
    when: "Just now",
    branch: "main",
  },
  {
    id: "marketing-site",
    name: "marketing-site",
    icon: LogoNext,
    domain: "acme.com",
    state: "ERROR",
    when: "18m ago",
    branch: "feat/pricing-v3",
  },
  {
    id: "docs",
    name: "docs",
    icon: LogoAstro,
    domain: "docs.acme.com",
    state: "READY",
    when: "2h ago",
    branch: "main",
  },
  {
    id: "telemetry-ingest",
    name: "telemetry-ingest",
    icon: LogoPython,
    domain: "ingest.acme.com",
    state: "READY",
    when: "Yesterday",
    branch: "main",
  },
];

const ACTIVITY = [
  { id: "a1", who: "Aiko Tanaka", what: "promoted checkout-api to production", when: "09:41" },
  { id: "a2", who: "Noor Rahman", what: "rotated the payments signing key", when: "09:12" },
  { id: "a3", who: "Tomás Ruiz", what: "opened a promote request for checkout-api", when: "08:55" },
  { id: "a4", who: "Jonas Weber", what: "invited Priya Nair as Developer", when: "Mon" },
  { id: "a5", who: "Aiko Tanaka", what: "added the region fra1 to telemetry-ingest", when: "Mon" },
];

const USAGE = [
  { id: "build", label: "Build minutes", used: 3904, limit: 6000, unit: "min" },
  { id: "bandwidth", label: "Bandwidth", used: 412, limit: 1000, unit: "GB" },
  { id: "invocations", label: "Function invocations", used: 8.2, limit: 10, unit: "M" },
  { id: "seats", label: "Seats", used: 7, limit: 10, unit: "" },
];

const number = new Intl.NumberFormat("en-US");

/** A personal home: what needs you first, then your projects, the team and the plan. */
export function WorkplacePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-10">
      <PageHeader
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline">
              Import repository
            </Button>
            <Button prefix={<Plus aria-hidden="true" />} size="sm">
              New project
            </Button>
          </div>
        }
        description="Tuesday, 4 November. Three things need you before anything else."
        title="Good morning, Mei"
      />

      <Card className="overflow-hidden">
        <MetricStrip columns={4}>
          <Metric
            delta={{ value: "+6", tone: "positive" }}
            label="Deployments today"
            trend={[18, 22, 19, 27, 24, 31, 38]}
            trendLabel="Deployments per day, last 7 days"
            value="38"
          />
          <Metric
            delta={{ value: "-0.8 pt", tone: "negative" }}
            footnote="Last 7 days"
            label="Build success"
            unit="%"
            value="97.4"
          />
          <Metric
            delta={{ value: "-9s", tone: "positive" }}
            footnote="Median, all projects"
            label="Build time"
            value="1m 12s"
          />
          <Metric footnote="of a $1,000 budget" label="Spend this month" value="$412" />
        </MetricStrip>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2" count={ATTENTION.length} title="Needs you">
          <ul className="divide-y divide-border">
            {ATTENTION.map((item) => (
              <li
                className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap"
                key={item.id}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)]",
                    item.tone,
                  )}
                >
                  <item.icon aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-foreground text-sm">{item.title}</p>
                  <p className="truncate font-mono text-muted-foreground text-xs">{item.detail}</p>
                </div>
                <span className="hidden shrink-0 text-muted-foreground text-xs sm:inline">
                  {item.time}
                </span>
                <ButtonLink href={item.href} size="sm" variant="outline">
                  {item.action}
                </ButtonLink>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          action={
            <Badge size="sm" variant="gray-subtle">
              Pro
            </Badge>
          }
          title="Plan usage"
        >
          <ul className="flex flex-col gap-4 p-4">
            {USAGE.map((meter) => {
              const share = Math.round((meter.used / meter.limit) * 100);
              return (
                <li className="flex flex-col gap-1.5" key={meter.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-foreground">{meter.label}</span>
                    <span className="text-muted-foreground text-xs tabular-nums">
                      {number.format(meter.used)}
                      {meter.unit ? ` ${meter.unit}` : ""} of {number.format(meter.limit)}
                      {meter.unit ? ` ${meter.unit}` : ""}
                    </span>
                  </div>
                  <Progress
                    aria-label={`${meter.label}: ${share}% used`}
                    size="sm"
                    value={share}
                    {...(share >= 80 ? { type: "warning" as const } : {})}
                  />
                </li>
              );
            })}
          </ul>
          <p className="mt-auto border-border border-t px-4 py-3 text-muted-foreground text-xs">
            Resets on 1 December. Function invocations are at 82%.
          </p>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          action={
            <ButtonLink
              href="/projects"
              size="sm"
              suffix={<ArrowRight aria-hidden="true" className="rtl:-scale-x-100" />}
              variant="ghost"
            >
              All projects
            </ButtonLink>
          }
          className="lg:col-span-2"
          title="Recent projects"
        >
          <ul className="divide-y divide-border">
            {PROJECTS.map((project) => (
              <li key={project.id}>
                <a
                  className="flex items-center gap-3 px-4 py-3 text-sm no-underline transition-colors duration-micro hover:bg-muted/50"
                  href={`/projects/${project.id}`}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background">
                    <project.icon aria-hidden="true" className="size-4 text-foreground" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium text-foreground">{project.name}</span>
                    <span className="truncate text-muted-foreground text-xs">{project.domain}</span>
                  </span>
                  <span className="hidden min-w-0 max-w-40 truncate font-mono text-muted-foreground text-xs md:inline">
                    {project.branch}
                  </span>
                  <span className="flex w-28 shrink-0 items-center justify-end gap-2">
                    <span className="text-muted-foreground text-xs">{project.when}</span>
                    <StatusDot state={project.state} titlePrefix={project.name} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Team activity">
          <ol className="flex flex-col p-4">
            {ACTIVITY.map((event, index) => (
              <li className="relative flex gap-3 pb-4 last:pb-0" key={event.id}>
                {index < ACTIVITY.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute start-3 top-7 bottom-0 w-px -translate-x-1/2 bg-border rtl:translate-x-1/2"
                  />
                ) : null}
                <Avatar size={24} username={event.who} />
                <p className="min-w-0 flex-1 text-muted-foreground text-sm leading-snug">
                  <span className="font-medium text-foreground">{event.who}</span> {event.what}
                </p>
                <time className="shrink-0 text-muted-foreground text-xs tabular-nums">
                  {event.when}
                </time>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}

function Panel({
  title,
  count,
  action,
  className,
  children,
}: {
  title: string;
  count?: number;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("flex min-w-0 flex-col overflow-hidden", className)}>
      <section aria-label={title} className="flex flex-1 flex-col">
        <header className="flex min-h-12 items-center justify-between gap-3 border-border border-b px-4 py-2">
          <h2 className="flex items-center gap-2 text-foreground text-sm">
            {title}
            {count !== undefined ? (
              <Badge size="sm" variant="gray-subtle">
                {count}
              </Badge>
            ) : null}
          </h2>
          {action}
        </header>
        {children}
      </section>
    </Card>
  );
}
