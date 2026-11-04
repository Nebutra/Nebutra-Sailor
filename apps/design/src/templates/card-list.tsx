"use client";

import {
  GitBranch,
  GridSquare,
  ListUnordered,
  LogoAstro,
  LogoNext,
  LogoNode,
  LogoPython,
  LogoReact,
  LogoRemix,
  LogoSvelte,
  LogoVue,
  MagnifyingGlass,
  MoreHorizontal,
  Plus,
  Trash,
} from "@nebutra/icons";
import { PageHeader, Sparkline } from "@nebutra/ui/layout";
import {
  Button,
  ButtonLink,
  Card,
  CopyMenuItem,
  type DeploymentState,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StatusDot,
  ToggleGroup,
  ToggleGroupItem,
  toast,
} from "@nebutra/ui/primitives";
import { type ComponentType, useMemo, useState } from "react";

type Icon = ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;

interface Project {
  id: string;
  framework: string;
  icon: Icon;
  domain: string;
  state: DeploymentState;
  commit: string;
  branch: string;
  /** Minutes since the last deployment. */
  age: number;
  /** Requests per hour over the last day. */
  traffic: number[];
}

// A slow wave per project, offset so no two lines look alike.
const wave = (seed: number, base: number) =>
  Array.from({ length: 24 }, (_, i) =>
    Math.round(base * (0.6 + 0.4 * Math.sin(i / 3 + seed) + 0.1 * Math.cos(i * seed))),
  );

const PROJECTS: Project[] = [
  {
    id: "checkout-api",
    framework: "Node.js",
    icon: LogoNode,
    domain: "api.acme.com",
    state: "READY",
    commit: "Retry payment intents on 409",
    branch: "main",
    age: 3,
    traffic: wave(1, 420),
  },
  {
    id: "fleet-console",
    framework: "React",
    icon: LogoReact,
    domain: "fleet.acme.com",
    state: "BUILDING",
    commit: "Move fleet map to the new tile server",
    branch: "main",
    age: 0,
    traffic: wave(2.4, 180),
  },
  {
    id: "marketing-site",
    framework: "Next.js",
    icon: LogoNext,
    domain: "acme.com",
    state: "ERROR",
    commit: "Pricing page: annual toggle",
    branch: "feat/pricing-v3",
    age: 18,
    traffic: wave(0.7, 960),
  },
  {
    id: "docs",
    framework: "Astro",
    icon: LogoAstro,
    domain: "docs.acme.com",
    state: "READY",
    commit: "Document the webhook signing change",
    branch: "main",
    age: 130,
    traffic: wave(3.1, 240),
  },
  {
    id: "telemetry-ingest",
    framework: "Python",
    icon: LogoPython,
    domain: "ingest.acme.com",
    state: "READY",
    commit: "Batch telemetry writes per robot",
    branch: "main",
    age: 1_310,
    traffic: wave(1.9, 1_800),
  },
  {
    id: "partner-portal",
    framework: "Remix",
    icon: LogoRemix,
    domain: "partners.acme.com",
    state: "READY",
    commit: "Show payout dates in the partner's time zone",
    branch: "main",
    age: 2_900,
    traffic: wave(4.2, 60),
  },
  {
    id: "status-page",
    framework: "SvelteKit",
    icon: LogoSvelte,
    domain: "status.acme.com",
    state: "READY",
    commit: "Group incidents by region",
    branch: "main",
    age: 5_800,
    traffic: wave(2.8, 90),
  },
  {
    id: "support-widget",
    framework: "Vue",
    icon: LogoVue,
    domain: "help.acme.com",
    state: "CANCELED",
    commit: "Lazy-load the chat transcript",
    branch: "chore/lazy-transcript",
    age: 9_400,
    traffic: wave(0.3, 40),
  },
];

type SortKey = "recent" | "name" | "traffic";

const SORTS: { id: SortKey; label: string }[] = [
  { id: "recent", label: "Last deployed" },
  { id: "name", label: "Name" },
  { id: "traffic", label: "Traffic" },
];

function since(minutes: number): string {
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / (60 * 24))}d ago`;
}

const total = (p: Project) => p.traffic.reduce((sum, n) => sum + n, 0);
const compact = new Intl.NumberFormat("en-US", { notation: "compact" });

/** Projects as cards when the thing has a face; one toggle turns them back into rows. */
export function ProjectsPage() {
  const [projects, setProjects] = useState(PROJECTS);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("recent");
  const [view, setView] = useState<"grid" | "list">("grid");

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = projects.filter(
      (p) => needle === "" || `${p.id} ${p.domain} ${p.framework}`.toLowerCase().includes(needle),
    );
    return [...matches].sort((a, b) =>
      sort === "name"
        ? a.id.localeCompare(b.id)
        : sort === "traffic"
          ? total(b) - total(a)
          : a.age - b.age,
    );
  }, [projects, query, sort]);

  const remove = (id: string) => {
    setProjects((all) => all.filter((p) => p.id !== id));
    toast.success(`${id} deleted`, {
      action: {
        label: "Undo",
        onClick: () => setProjects((all) => PROJECTS.filter((p) => p.id === id || all.includes(p))),
      },
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 pb-10">
      <PageHeader
        actions={
          <ButtonLink href="/projects/new" prefix={<Plus aria-hidden="true" />} size="sm">
            New project
          </ButtonLink>
        }
        description={`${projects.length} projects in Acme Robotics, deployed from GitHub.`}
        title="Projects"
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-auto sm:min-w-48 sm:max-w-sm sm:flex-1">
          <Input
            aria-label="Search projects"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search projects"
            prefix={<MagnifyingGlass aria-hidden="true" />}
            size="sm"
            type="search"
            value={query}
          />
        </div>
        <div className="ms-auto flex items-center gap-2">
          <Select onValueChange={(value) => value && setSort(value as SortKey)} value={sort}>
            <SelectTrigger aria-label="Sort projects" className="w-40" size="small">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ToggleGroup
            aria-label="View"
            onValueChange={(value) => {
              if (value === "grid" || value === "list") setView(value);
            }}
            size="sm"
            type="single"
            value={view}
          >
            <ToggleGroupItem aria-label="Grid" value="grid">
              <GridSquare aria-hidden="true" className="size-4" />
            </ToggleGroupItem>
            <ToggleGroupItem aria-label="List" value="list">
              <ListUnordered aria-hidden="true" className="size-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState.Root
          description={`No project name, domain or framework contains "${query}".`}
          icon={<EmptyState.Icon icon={<MagnifyingGlass aria-hidden="true" />} />}
          live
          title="No matching projects"
          variant="no-results"
        >
          <Button onClick={() => setQuery("")} size="sm" variant="outline">
            Clear search
          </Button>
        </EmptyState.Root>
      ) : view === "grid" ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((project) => (
            <li key={project.id}>
              <ProjectCard onRemove={remove} project={project} />
            </li>
          ))}
          {query === "" ? (
            <li>
              <a
                className="flex h-full min-h-48 flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-border border-dashed p-6 text-center text-muted-foreground text-sm no-underline transition-colors duration-micro hover:border-foreground/30 hover:text-foreground"
                href="/projects/new"
              >
                <Plus aria-hidden="true" className="size-5" />
                <span className="font-medium text-foreground">New project</span>
                <span>Import a repository or start from a template.</span>
              </a>
            </li>
          ) : null}
        </ul>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {shown.map((project) => (
              <li className="relative flex items-center gap-3 px-4 py-3" key={project.id}>
                <FrameworkMark project={project} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <a
                    className="truncate font-medium text-foreground text-sm no-underline after:absolute after:inset-0"
                    href={`/projects/${project.id}`}
                  >
                    {project.id}
                  </a>
                  <span className="truncate text-muted-foreground text-xs">{project.domain}</span>
                </span>
                <span className="hidden min-w-0 max-w-64 flex-1 truncate text-muted-foreground text-sm lg:block">
                  {project.commit}
                </span>
                <span className="hidden w-24 items-center gap-1.5 font-mono text-muted-foreground text-xs md:flex">
                  <GitBranch aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="truncate">{project.branch}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-muted-foreground text-xs">{since(project.age)}</span>
                  <StatusDot state={project.state} titlePrefix={project.id} />
                </span>
                <ProjectMenu onRemove={remove} project={project} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function ProjectCard({ project, onRemove }: { project: Project; onRemove: (id: string) => void }) {
  return (
    // The name is a stretched link; the menu comes later in the DOM, so it paints above it.
    <Card className="relative flex h-full flex-col gap-4 p-4 transition-colors duration-micro hover:border-foreground/20">
      <div className="flex items-start gap-3">
        <FrameworkMark project={project} />
        <div className="flex min-w-0 flex-1 flex-col">
          <a
            className="truncate font-medium text-foreground text-sm no-underline after:absolute after:inset-0 after:rounded-[inherit]"
            href={`/projects/${project.id}`}
          >
            {project.id}
          </a>
          <span className="truncate text-muted-foreground text-xs">{project.domain}</span>
        </div>
        <ProjectMenu onRemove={onRemove} project={project} />
      </div>

      <Sparkline
        className="h-10 w-full text-primary"
        data={project.traffic}
        label={`${project.id}: ${compact.format(total(project))} requests in the last 24 hours`}
      />

      <div className="mt-auto flex flex-col gap-1.5">
        <p className="truncate text-foreground text-sm">{project.commit}</p>
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          <StatusDot state={project.state} titlePrefix={project.id} />
          <span>{since(project.age)}</span>
          <span aria-hidden="true">·</span>
          <span className="flex min-w-0 items-center gap-1 font-mono">
            <GitBranch aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{project.branch}</span>
          </span>
        </div>
      </div>
    </Card>
  );
}

function FrameworkMark({ project }: { project: Project }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-background"
    >
      <project.icon aria-hidden="true" className="size-4 text-foreground" />
    </span>
  );
}

function ProjectMenu({ project, onRemove }: { project: Project; onRemove: (id: string) => void }) {
  return (
    <div className="relative shrink-0">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={`Actions for ${project.id}`}
              shape="square"
              size="sm"
              variant="ghost"
            >
              <MoreHorizontal aria-hidden="true" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <CopyMenuItem successMessage="Domain copied" value={`https://${project.domain}`}>
            Copy domain
          </CopyMenuItem>
          <DropdownMenuItem render={(props) => <a {...props} href="/deployments" />}>
            View deployments
          </DropdownMenuItem>
          <DropdownMenuItem render={(props) => <a {...props} href={`/projects/${project.id}`} />}>
            Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive-strong"
            onClick={() => onRemove(project.id)}
          >
            <Trash aria-hidden="true" className="size-4" />
            Delete project
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
