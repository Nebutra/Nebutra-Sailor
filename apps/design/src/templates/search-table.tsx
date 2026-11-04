"use client";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  MagnifyingGlass,
  Plus,
} from "@nebutra/icons";
import { ErrorState, PageHeader } from "@nebutra/ui/layout";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  type DeploymentState,
  EmptyState,
  FilterPills,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  StatusDot,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  toast,
} from "@nebutra/ui/primitives";
import { useMemo, useState } from "react";

interface Deployment {
  id: string;
  project: string;
  message: string;
  branch: string;
  environment: "Production" | "Preview";
  state: DeploymentState;
  /** Seconds. */
  duration: number;
  /** Minutes before now. */
  age: number;
  author: string;
}

const PROJECTS = ["checkout-api", "fleet-console", "marketing-site", "docs", "telemetry-ingest"];
const AUTHORS = ["Mei Lin", "Tomás Ruiz", "Aiko Tanaka", "Noor Rahman", "Jonas Weber"];
const MESSAGES = [
  "Retry payment intents on 409",
  "Move fleet map to the new tile server",
  "Pricing page: annual toggle",
  "Document the webhook signing change",
  "Batch telemetry writes per robot",
  "Bump the checkout timeout to 8s",
  "Fix the empty cart redirect",
  "Add fra1 to the ingest regions",
];
const STATES: DeploymentState[] = [
  "READY",
  "READY",
  "READY",
  "BUILDING",
  "READY",
  "ERROR",
  "READY",
  "CANCELED",
];

// Forty-six deterministic rows: the same table on the server and in the browser.
const DEPLOYMENTS: Deployment[] = Array.from({ length: 46 }, (_, i) => ({
  id: `dpl_${(7_340_211 + i * 7919).toString(36)}`,
  project: PROJECTS[i % PROJECTS.length] as string,
  message: MESSAGES[(i * 3) % MESSAGES.length] as string,
  branch: i % 4 === 0 ? `feat/${["annual", "tiles", "retry", "fra1"][i % 3]}` : "main",
  environment: i % 3 === 0 ? "Preview" : "Production",
  state: i === 0 ? "BUILDING" : (STATES[(i * 5) % STATES.length] as DeploymentState),
  duration: 38 + ((i * 37) % 160),
  age: i === 0 ? 0 : 4 + i * 23 + ((i * 13) % 17),
  author: AUTHORS[(i * 2) % AUTHORS.length] as string,
}));

type SortKey = "created" | "duration" | "project";
type Sort = { key: SortKey; direction: "asc" | "desc" };

// Ascending reads oldest first, so "created" is the negated age.
const SORT_VALUE: Record<Exclude<SortKey, "project">, (row: Deployment) => number> = {
  created: (row) => -row.age,
  duration: (row) => row.duration,
};

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "READY", label: "Ready" },
  { value: "BUILDING", label: "Building" },
  { value: "ERROR", label: "Error" },
  { value: "CANCELED", label: "Canceled" },
];

function since(minutes: number): string {
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / (60 * 24))}d ago`;
}

function took(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export interface DeploymentsPageProps {
  /** Where the data request is. In an app this comes from your query, not a prop. */
  state?: "loaded" | "loading" | "empty" | "error";
}

/** Search, filter and sort a long list, act on a selection, and page through it. */
export function DeploymentsPage({ state = "loaded" }: DeploymentsPageProps) {
  // Loaded and empty are both answers; loading and error have no rows yet.
  const answered = state === "loaded" || state === "empty";
  const [rows, setRows] = useState<Deployment[]>(state === "loaded" ? DEPLOYMENTS : []);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [environment, setEnvironment] = useState("all");
  const [sort, setSort] = useState<Sort>({ key: "created", direction: "desc" });
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [confirming, setConfirming] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = rows.filter(
      (row) =>
        (status === "all" || row.state === status) &&
        (environment === "all" || row.environment === environment) &&
        (needle === "" ||
          `${row.id} ${row.project} ${row.message} ${row.branch} ${row.author}`
            .toLowerCase()
            .includes(needle)),
    );
    const sign = sort.direction === "asc" ? 1 : -1;
    const key = sort.key;
    return [...matches].sort((a, b) =>
      key === "project"
        ? sign * a.project.localeCompare(b.project)
        : sign * (SORT_VALUE[key](a) - SORT_VALUE[key](b)),
    );
  }, [rows, query, status, environment, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * pageSize, current * pageSize + pageSize);
  const allVisibleSelected = visible.length > 0 && visible.every((r) => selected.includes(r.id));
  const someVisibleSelected = visible.some((r) => selected.includes(r.id));

  const counts = useMemo(() => {
    const by = new Map<string, number>();
    for (const row of rows) by.set(row.state, (by.get(row.state) ?? 0) + 1);
    return by;
  }, [rows]);

  const resetPage = () => setPage(0);
  const clearFilters = () => {
    setQuery("");
    setStatus("all");
    setEnvironment("all");
    resetPage();
  };
  const toggleSort = (key: SortKey) =>
    setSort((s) =>
      s.key === key
        ? { key, direction: s.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === "project" ? "asc" : "desc" },
    );
  const toggleRow = (id: string, on: boolean) =>
    setSelected((ids) => (on ? [...ids, id] : ids.filter((x) => x !== id)));

  const redeploy = () => {
    const count = selected.length;
    setRows((all) =>
      all.map((row) => (selected.includes(row.id) ? { ...row, state: "QUEUED", age: 0 } : row)),
    );
    setSelected([]);
    toast.success(`${count} ${count === 1 ? "deployment" : "deployments"} queued`);
  };
  const remove = () => {
    const count = selected.length;
    setRows((all) => all.filter((row) => !selected.includes(row.id)));
    setSelected([]);
    setConfirming(false);
    toast.success(`${count} ${count === 1 ? "deployment" : "deployments"} deleted`);
  };

  const ariaSort = (key: SortKey) =>
    sort.key === key ? (sort.direction === "asc" ? "ascending" : "descending") : "none";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 pb-10">
      <PageHeader
        actions={
          <Button prefix={<Plus aria-hidden="true" />} size="sm">
            Deploy
          </Button>
        }
        description="Every build in Acme Robotics. Select rows to redeploy or delete several at once."
        title="Deployments"
      />

      {answered && rows.length === 0 ? null : (
        <div className="flex min-h-9 flex-wrap items-center gap-2">
          {selected.length > 0 ? (
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <span className="text-foreground text-sm tabular-nums">
                {selected.length} selected
              </span>
              <Button onClick={() => setSelected([])} size="sm" variant="ghost">
                Clear
              </Button>
              <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
              <Button onClick={redeploy} size="sm" variant="outline">
                Redeploy
              </Button>
              <Button onClick={() => setConfirming(true)} size="sm" variant="destructive">
                Delete
              </Button>
            </div>
          ) : (
            <>
              <div className="min-w-56 flex-1 sm:max-w-xs">
                <Input
                  aria-label="Search deployments"
                  onChange={(event) => {
                    setQuery(event.target.value);
                    resetPage();
                  }}
                  placeholder="Search by project, commit or author"
                  prefix={<MagnifyingGlass aria-hidden="true" />}
                  size="sm"
                  type="search"
                  value={query}
                />
              </div>
              <Select
                onValueChange={(value) => {
                  if (value) setEnvironment(value);
                  resetPage();
                }}
                value={environment}
              >
                <SelectTrigger aria-label="Environment" className="w-44" size="small">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All environments</SelectItem>
                  <SelectItem value="Production">Production</SelectItem>
                  <SelectItem value="Preview">Preview</SelectItem>
                </SelectContent>
              </Select>
              <FilterPills
                className="w-full md:w-auto"
                onValueChange={(value) => {
                  setStatus(value);
                  resetPage();
                }}
                options={STATUS_FILTERS.map((f) =>
                  answered
                    ? { ...f, count: f.value === "all" ? rows.length : (counts.get(f.value) ?? 0) }
                    : f,
                )}
                size="sm"
                value={status}
              />
            </>
          )}
        </div>
      )}

      <Card className="overflow-hidden">
        {state === "loading" ? (
          <LoadingRows />
        ) : state === "error" ? (
          <ErrorState
            errorId="req_01JC8Q4Z2V"
            message="The deployments service did not answer in 10 seconds. Nothing was changed."
            onRetry={() => toast("Retrying…")}
            title="Deployments did not load"
          />
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState.Root
              description="Push to a connected branch, or deploy from the command line. Each build shows up here."
              icon={<EmptyState.Icon icon={<Layers aria-hidden="true" />} />}
              title="No deployments yet"
            >
              <Button prefix={<Plus aria-hidden="true" />} size="sm">
                Deploy a project
              </Button>
            </EmptyState.Root>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState.Root
              description="Nothing matches these filters. Clear them to see every deployment."
              icon={<EmptyState.Icon icon={<MagnifyingGlass aria-hidden="true" />} />}
              live
              title="No matching deployments"
              variant="no-results"
            >
              <Button onClick={clearFilters} size="sm" variant="outline">
                Clear filters
              </Button>
            </EmptyState.Root>
          </div>
        ) : (
          <Table bare>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    aria-label="Select all on this page"
                    checked={allVisibleSelected}
                    indeterminate={someVisibleSelected && !allVisibleSelected}
                    onCheckedChange={(on) =>
                      setSelected((ids) =>
                        on
                          ? [...new Set([...ids, ...visible.map((r) => r.id)])]
                          : ids.filter((id) => !visible.some((r) => r.id === id)),
                      )
                    }
                  />
                </TableHead>
                <TableHead>Deployment</TableHead>
                <TableHead aria-sort={ariaSort("project")} className="hidden sm:table-cell">
                  <SortButton
                    label="Project"
                    onClick={() => toggleSort("project")}
                    sort={sort}
                    sortKey="project"
                  />
                </TableHead>
                <TableHead className="hidden md:table-cell">Status</TableHead>
                <TableHead aria-sort={ariaSort("duration")} className="hidden lg:table-cell">
                  <SortButton
                    label="Duration"
                    onClick={() => toggleSort("duration")}
                    sort={sort}
                    sortKey="duration"
                  />
                </TableHead>
                <TableHead
                  alignment="end"
                  aria-sort={ariaSort("created")}
                  className="hidden sm:table-cell"
                >
                  <SortButton
                    label="Created"
                    onClick={() => toggleSort("created")}
                    sort={sort}
                    sortKey="created"
                  />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((row) => (
                <TableRow
                  data-state={selected.includes(row.id) ? "selected" : undefined}
                  key={row.id}
                >
                  <TableCell>
                    <Checkbox
                      aria-label={`Select ${row.id}`}
                      checked={selected.includes(row.id)}
                      onCheckedChange={(on) => toggleRow(row.id, on)}
                    />
                  </TableCell>
                  <TableCell className="max-w-72">
                    <a
                      className="flex min-w-0 flex-col gap-0.5 no-underline"
                      href={`/deployments/${row.id}`}
                    >
                      <span className="truncate text-foreground text-sm">{row.message}</span>
                      <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs">
                        <span className="font-mono">{row.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate font-mono">{row.branch}</span>
                      </span>
                      {/* On a phone the side columns fold into the row's own lines. */}
                      <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs sm:hidden">
                        <StatusDot label state={row.state} titlePrefix={row.id} />
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{row.project}</span>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">{since(row.age)}</span>
                      </span>
                    </a>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <span className="flex flex-col gap-1">
                      <span className="text-foreground text-sm">{row.project}</span>
                      <span className="md:hidden">
                        <StatusDot label state={row.state} titlePrefix={row.id} />
                      </span>
                      <Badge
                        className="hidden w-fit md:inline-flex"
                        size="sm"
                        variant={row.environment === "Production" ? "blue-subtle" : "gray-subtle"}
                      >
                        {row.environment}
                      </Badge>
                    </span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <StatusDot label state={row.state} titlePrefix={row.id} />
                  </TableCell>
                  <TableCell className="hidden font-mono text-muted-foreground text-xs tabular-nums lg:table-cell">
                    {row.state === "QUEUED" || row.state === "BUILDING" ? "–" : took(row.duration)}
                  </TableCell>
                  <TableCell alignment="end" className="hidden sm:table-cell">
                    <span className="inline-flex items-center justify-end gap-2 whitespace-nowrap">
                      <span className="text-muted-foreground text-xs">{since(row.age)}</span>
                      <Avatar aria-hidden="true" size={20} username={row.author} />
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {answered && filtered.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-border border-t px-4 py-3 text-muted-foreground text-sm">
            <span className="tabular-nums">
              {current * pageSize + 1}–{Math.min(filtered.length, (current + 1) * pageSize)} of{" "}
              {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              <Select
                onValueChange={(value) => {
                  if (value) setPageSize(Number(value));
                  resetPage();
                }}
                value={String(pageSize)}
              >
                <SelectTrigger aria-label="Rows per page" className="w-28" size="small">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[10, 20, 50].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n} per page
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <nav aria-label="Pagination" className="flex items-center gap-1">
                <Button
                  aria-label="Previous page"
                  disabled={current === 0}
                  onClick={() => setPage(current - 1)}
                  shape="square"
                  size="sm"
                  variant="outline"
                >
                  <ChevronLeft aria-hidden="true" className="rtl:-scale-x-100" />
                </Button>
                <span aria-live="polite" className="min-w-20 text-center tabular-nums">
                  Page {current + 1} of {pages}
                </span>
                <Button
                  aria-label="Next page"
                  disabled={current >= pages - 1}
                  onClick={() => setPage(current + 1)}
                  shape="square"
                  size="sm"
                  variant="outline"
                >
                  <ChevronRight aria-hidden="true" className="rtl:-scale-x-100" />
                </Button>
              </nav>
            </div>
          </div>
        ) : null}
      </Card>

      <ConfirmDialog
        confirmText={`Delete ${selected.length}`}
        description="The builds and their logs are removed. Domains pointing at them move to the previous production deployment."
        onConfirm={remove}
        onOpenChange={setConfirming}
        open={confirming}
        title={`Delete ${selected.length} ${selected.length === 1 ? "deployment" : "deployments"}?`}
        variant="destructive"
      />
    </div>
  );
}

function SortButton({
  label,
  sortKey,
  sort,
  onClick,
}: {
  label: string;
  sortKey: SortKey;
  sort: Sort;
  onClick: () => void;
}) {
  const active = sort.key === sortKey;
  const Icon = !active ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;
  return (
    <Button
      className="-ms-2 h-7 gap-1 px-2 font-medium text-muted-foreground data-[active=true]:text-foreground"
      data-active={active}
      onClick={onClick}
      size="tiny"
      suffix={<Icon aria-hidden="true" className="size-3" />}
      variant="ghost"
    >
      {label}
    </Button>
  );
}

function LoadingRows() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading deployments"
      className="divide-y divide-border"
      role="status"
    >
      {Array.from({ length: 6 }, (_, i) => (
        <div className="flex items-center gap-4 px-4 py-3.5" key={i}>
          <Skeleton height={16} width={16} squared />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton height={12} width={`${60 - (i % 3) * 12}%`} />
            <Skeleton height={10} width="30%" />
          </div>
          <Skeleton className="hidden md:block" height={12} width={96} />
          <Skeleton height={12} width={56} />
        </div>
      ))}
    </div>
  );
}
