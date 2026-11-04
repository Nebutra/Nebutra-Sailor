"use client";

import {
  CheckCircle,
  GitBranch,
  GitCommit,
  Globe,
  MoreHorizontal,
  RefreshClockwise,
  Warning,
} from "@nebutra/icons";
import { PageHeader } from "@nebutra/ui/layout";
import {
  Avatar,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  ButtonLink,
  Card,
  ConfirmDialog,
  CopyButton,
  CopyMenuItem,
  Description,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  StatusDot,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast,
} from "@nebutra/ui/primitives";
import { useState } from "react";

const DEPLOYMENT = {
  id: "dpl_8Kq2mVw4",
  project: "checkout-api",
  message: "Retry payment intents on 409",
  branch: "main",
  commit: "4f2a9c1e7b03d58a",
  author: "Tomás Ruiz",
  url: "checkout-api-8kq2mvw4.acme.app",
  domains: ["api.acme.com", "checkout-api.acme.app"],
};

/** Build phases with their start and length in seconds, drawn as a waterfall. */
const PHASES = [
  { id: "queue", label: "Queued", start: 0, length: 3 },
  { id: "clone", label: "Clone repository", start: 3, length: 2 },
  {
    id: "install",
    label: "Install dependencies",
    start: 5,
    length: 18,
    note: "pnpm, 412 packages, cache hit",
  },
  { id: "build", label: "Build", start: 23, length: 41, note: "1 warning" },
  { id: "upload", label: "Upload output", start: 64, length: 6 },
  { id: "domains", label: "Assign domains", start: 70, length: 2 },
];
const TOTAL = 72;

const LOG = [
  { t: "09:38:05", text: "Cloning github.com/acme/checkout-api (branch main, commit 4f2a9c1)" },
  { t: "09:38:07", text: "Restored build cache from the previous deployment" },
  { t: "09:38:07", text: "Running pnpm install --frozen-lockfile" },
  { t: "09:38:25", text: "Packages: +412 · Done in 17.6s" },
  { t: "09:38:25", text: "Running pnpm build" },
  {
    t: "09:38:51",
    text: "warn  src/payments/intent.ts: retry budget is read from env and has no default",
    level: "warn" as const,
  },
  { t: "09:39:06", text: "Compiled 38 routes in 40.8s" },
  { t: "09:39:12", text: "Uploaded 14.2 MB in 6 files" },
  { t: "09:39:14", text: "Assigned api.acme.com and checkout-api.acme.app" },
  { t: "09:39:14", text: "Deployment ready" },
];

const FUNCTIONS = [
  { route: "POST /v1/checkout", runtime: "Node.js 22", region: "iad1", size: "1.8 MB", p95: 388 },
  {
    route: "POST /v1/payments/intent",
    runtime: "Node.js 22",
    region: "iad1",
    size: "2.1 MB",
    p95: 612,
  },
  { route: "GET /v1/cart/:id", runtime: "Edge", region: "Global", size: "312 KB", p95: 96 },
  {
    route: "POST /v1/webhooks/payments",
    runtime: "Node.js 22",
    region: "iad1",
    size: "940 KB",
    p95: 74,
  },
];

const ACTIVITY = [
  { id: "e1", who: "Aiko Tanaka", what: "promoted this deployment to production", when: "09:41" },
  {
    id: "e2",
    who: "Tomás Ruiz",
    what: "requested a promote and asked Mei Lin to approve",
    when: "09:39",
  },
  {
    id: "e3",
    who: "Tomás Ruiz",
    what: "pushed 4f2a9c1 to main, which started this build",
    when: "09:38",
  },
];

/** One deployment: its facts, its build as a waterfall, and the activity around it. */
export function DeploymentDetailPage() {
  const [redeploying, setRedeploying] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const redeploy = () => {
    setRedeploying(true);
    window.setTimeout(() => {
      setRedeploying(false);
      toast.success("Redeploy queued", { description: "Same commit, fresh build cache." });
    }, 800);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-10">
      <PageHeader
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              loading={redeploying}
              onClick={redeploy}
              prefix={<RefreshClockwise aria-hidden="true" />}
              size="sm"
              variant="outline"
            >
              Redeploy
            </Button>
            <ButtonLink
              href={`https://${DEPLOYMENT.domains[0]}`}
              rel="noreferrer"
              size="sm"
              target="_blank"
            >
              Visit
            </ButtonLink>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button aria-label="More actions" shape="square" size="sm" variant="outline">
                    <MoreHorizontal aria-hidden="true" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                <CopyMenuItem successMessage="URL copied" value={`https://${DEPLOYMENT.url}`}>
                  Copy deployment URL
                </CopyMenuItem>
                <DropdownMenuItem render={(props) => <a {...props} href="/deployments" />}>
                  All deployments
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive-strong"
                  onClick={() => setConfirming(true)}
                >
                  Delete deployment
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
        breadcrumbs={
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/deployments">Deployments</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href={`/projects/${DEPLOYMENT.project}`}>
                  {DEPLOYMENT.project}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="font-mono">{DEPLOYMENT.id}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        }
        description={`${DEPLOYMENT.project} · built from ${DEPLOYMENT.branch} by ${DEPLOYMENT.author}`}
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <StatusDot label state="READY" />
            <Badge size="sm" variant="blue-subtle">
              Production
            </Badge>
            <Badge size="sm" variant="gray-subtle">
              Current
            </Badge>
          </span>
        }
        title={DEPLOYMENT.message}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
            <Description
              content={
                <span className="inline-flex items-center gap-1">
                  <span className="truncate font-mono">{DEPLOYMENT.id}</span>
                  <CopyButton
                    className="size-6"
                    successMessage="ID copied"
                    tooltipText="Copy deployment ID"
                    value={DEPLOYMENT.id}
                  />
                </span>
              }
              title="Deployment"
            />
            <Description content="4 Nov, 09:38" title="Created" />
            <Description content={<span className="tabular-nums">1m 12s</span>} title="Duration" />
            <Description content="Washington, D.C. (iad1)" title="Region" />
            <Description content="Node.js 22" title="Runtime" />
            <Description
              content="14.2 MB"
              title="Output"
              tooltip="Everything uploaded for this deployment: functions, static files and source maps."
            />
          </div>
          <div className="mt-5 flex flex-col gap-2 border-border border-t pt-5">
            <h2 className="text-muted-foreground text-sm">Domains</h2>
            <ul className="flex flex-col gap-1.5">
              {DEPLOYMENT.domains.map((domain) => (
                <li className="flex items-center gap-2 text-sm" key={domain}>
                  <Globe aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium text-foreground">{domain}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-foreground text-sm">Source</h2>
          <div className="flex items-start gap-3">
            <Avatar size={32} username={DEPLOYMENT.author} />
            <div className="flex min-w-0 flex-col">
              <p className="text-foreground text-sm">{DEPLOYMENT.message}</p>
              <p className="text-muted-foreground text-xs">{DEPLOYMENT.author} · 4 Nov, 09:37</p>
            </div>
          </div>
          <ul className="flex flex-col gap-2 text-sm">
            <li className="flex items-center gap-2">
              <GitBranch aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="font-mono text-foreground">{DEPLOYMENT.branch}</span>
            </li>
            <li className="flex items-center gap-2">
              <GitCommit aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="font-mono text-foreground">{DEPLOYMENT.commit.slice(0, 7)}</span>
              <CopyButton
                className="size-6"
                successMessage="Commit SHA copied"
                tooltipText="Copy full commit SHA"
                value={DEPLOYMENT.commit}
              />
            </li>
          </ul>
        </Card>
      </div>

      <Tabs defaultValue="build">
        <TabsList className="w-full justify-start overflow-x-auto" variant="line">
          <TabsTrigger value="build">Build</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
          <TabsTrigger badge={FUNCTIONS.length} value="functions">
            Functions
          </TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent className="pt-4" value="build">
          <Card className="p-5">
            <ol
              aria-label={`Build phases, ${TOTAL} seconds in total`}
              className="flex flex-col gap-3"
            >
              {PHASES.map((phase) => (
                <li
                  className="grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[13rem_minmax(0,1fr)_3rem]"
                  key={phase.id}
                >
                  <span className="flex min-w-0 items-center gap-2 text-sm">
                    <CheckCircle
                      aria-hidden="true"
                      className="size-4 shrink-0 text-success-strong"
                    />
                    <span className="truncate text-foreground">{phase.label}</span>
                    {phase.note ? (
                      <span className="hidden truncate text-muted-foreground text-xs xl:inline">
                        {phase.note}
                      </span>
                    ) : null}
                  </span>
                  <span
                    aria-hidden="true"
                    className="relative col-span-2 h-2 rounded-full bg-muted sm:col-span-1 sm:col-start-2 sm:row-start-1"
                  >
                    <span
                      className="absolute inset-y-0 rounded-full bg-primary/80"
                      style={{
                        insetInlineStart: `${(phase.start / TOTAL) * 100}%`,
                        width: `max(0.375rem, ${(phase.length / TOTAL) * 100}%)`,
                      }}
                    />
                  </span>
                  <span className="col-start-2 row-start-1 text-end font-mono text-muted-foreground text-xs tabular-nums sm:col-start-3">
                    {phase.length}s
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </TabsContent>

        <TabsContent className="pt-4" value="logs">
          <Card className="overflow-hidden">
            <ol
              aria-label="Build log"
              className="max-h-96 overflow-auto bg-muted/40 py-3 font-mono text-xs leading-relaxed"
            >
              {LOG.map((line) => (
                <li
                  className={
                    line.level === "warn"
                      ? "flex gap-4 bg-warning/10 px-4 text-warning-strong"
                      : "flex gap-4 px-4 text-foreground"
                  }
                  key={`${line.t} ${line.text}`}
                >
                  <span className="shrink-0 select-none text-muted-foreground tabular-nums">
                    {line.t}
                  </span>
                  <span className="flex min-w-0 gap-1.5 whitespace-pre-wrap break-words">
                    {line.level === "warn" ? (
                      <Warning aria-label="Warning" className="mt-0.5 size-3.5 shrink-0" />
                    ) : null}
                    {line.text}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </TabsContent>

        <TabsContent className="pt-4" value="functions">
          <Card className="overflow-hidden">
            <Table bare>
              <TableHeader>
                <TableRow>
                  <TableHead>Route</TableHead>
                  <TableHead className="hidden sm:table-cell">Runtime</TableHead>
                  <TableHead className="hidden md:table-cell">Region</TableHead>
                  <TableHead className="hidden md:table-cell" numeric>
                    Size
                  </TableHead>
                  <TableHead numeric>p95</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {FUNCTIONS.map((fn) => (
                  <TableRow key={fn.route}>
                    <TableCell className="font-mono text-xs">{fn.route}</TableCell>
                    <TableCell className="hidden sm:table-cell">{fn.runtime}</TableCell>
                    <TableCell className="hidden md:table-cell">{fn.region}</TableCell>
                    <TableCell className="hidden md:table-cell" numeric>
                      {fn.size}
                    </TableCell>
                    <TableCell className={fn.p95 > 500 ? "text-warning-strong" : undefined} numeric>
                      {fn.p95} ms
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent className="pt-4" value="activity">
          <Card className="p-5">
            <ol className="flex flex-col">
              {ACTIVITY.map((event, index) => (
                <li className="relative flex gap-3 pb-5 last:pb-0" key={event.id}>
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
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        confirmText="Delete deployment"
        description="Its URL stops answering and its logs are removed. The production domains move to the previous ready deployment."
        onConfirm={() => {
          setConfirming(false);
          toast.success(`${DEPLOYMENT.id} deleted`, {
            description: "api.acme.com now points at the previous deployment.",
          });
        }}
        onOpenChange={setConfirming}
        open={confirming}
        title={`Delete ${DEPLOYMENT.id}?`}
        variant="destructive"
      />
    </div>
  );
}
