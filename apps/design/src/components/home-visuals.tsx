"use client";
// @primitive-exempt: the language options are toggle chips led by the language's palette glyph, the same control the header crumb exposes; FilterPills has no slot for it.
// @brand-exempt: design-system documentation copy; it names the packages in prose and code and carries no brand colour or domain literal.

/**
 * The home page's live pieces: a Nebutra product built from the library, the
 * language strip that re-skins it, and the ecosystem tabs with a working
 * preview of each product.
 *
 * Nothing in the scene is a screenshot or a mock. The tabs, table, status dots,
 * badges, switch and buttons are `@nebutra/ui` exports, and every colour,
 * radius, face and shadow resolves against the semantic tokens — so the
 * language strip above it does not swap a picture, it re-skins the page the
 * scene is standing on. That is the argument this site makes, shown at the size
 * the product would actually render it.
 *
 * The rows are fixtures. They exist so the scene has something to show; no
 * figure on the page is claimed to be a measurement of anything.
 *
 * The ecosystem previews follow the same rule. Each is the real thing at a
 * smaller size: the language picker drives the header's state, the palette is
 * generated in the browser, the icons are imported, the motion is AnimateIn,
 * the template is its own preview route in a frame, the MCP call goes to the
 * endpoint, and the token file is read off this page's computed styles.
 *
 * Every word of chrome comes from the visuals pack for the page's language
 * (`lib/i18n`). The fixtures — commit messages, branches, key and member names —
 * are data a product would show as typed, so they stay as they are.
 */

import { BrandMark } from "@nebutra/brand";
import {
  Analytics,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Bookmark,
  Box,
  Calendar,
  Camera,
  ChartBarMiddle,
  Check,
  Clock,
  Cloud,
  Code,
  Command,
  Compass,
  Copy,
  CreditCard,
  Database,
  Download,
  Envelope,
  Eye,
  Filter,
  Flag,
  GitBranch,
  Globe,
  Heart,
  Home,
  Inbox,
  Key,
  Layers,
  Lightning,
  LogoGithub,
  MagnifyingGlass,
  Menu,
  Message,
  Moon,
  Pencil,
  Play,
  Plus,
  Robot,
  SettingsSliders,
  Share,
  Shield,
  Sparkles,
  Star,
  Sun,
  Tag,
  Target,
  Terminal,
  Trash,
  User,
  Users,
  Warning,
  Webhook,
} from "@nebutra/icons";
import { LANGUAGES, useDesignLanguage } from "@nebutra/theme/language-switcher";
import { useTheme } from "@nebutra/tokens";
import { AnimateIn, AnimateInGroup } from "@nebutra/ui/components";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  CopyButton,
  Input,
  Kbd,
  Slider,
  StatusDot,
  Switch,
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
  ToggleGroup,
  ToggleGroupItem,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import Link from "next/link";
import * as React from "react";
import { CommandLine } from "@/components/command-line";
import { StatusBadge } from "@/components/ecosystem-card";
import { type Mode, PaletteDots } from "@/components/language-gallery";
import { usePrefersReducedMotion } from "@/components/motion-kit";
import { Segmented } from "@/components/segmented";
import { EnglishMark } from "@/components/site-english";
import { useDocumentDirection } from "@/components/site-nav";
import { generateScale, oklchToHex, wcagContrast } from "@/lib/color";
import {
  type EcosystemItem,
  type EcosystemProductId,
  type McpTool,
  mcpTools,
  readMcpReply,
  tabLabel,
} from "@/lib/ecosystem";
import { fill, rich } from "@/lib/i18n/format";
import { languageTagline } from "@/lib/i18n/languages";
import { isTranslated } from "@/lib/i18n/locale";
import { shellMessages, type VisualMessages } from "@/lib/i18n/messages";
import { useSiteLocale, useVisualMessages } from "@/lib/i18n/use-site-locale";
import { previewHref, TEMPLATES } from "@/lib/templates";
import { useCopy } from "@/lib/use-copy";
import { useMounted } from "@/lib/use-mounted";

type View = "deployments" | "keys";

/** How long ago, as a number and a unit, so each language words it. */
interface Age {
  n: number;
  unit: "minutes" | "hours" | "days";
}

/** An age in one of the scene's two shapes: bare in a column, or "… ago" in a sentence. */
function formatAge(scene: VisualMessages["scene"], age: Age, shape: "ageValue" | "ago"): string {
  return fill(scene[shape], { time: fill(scene[age.unit], { n: age.n }) });
}

const DEPLOYMENTS = [
  {
    id: "d1",
    name: "sailor-web",
    commit: "fix: tenant switch keeps the active plan",
    state: "READY",
    env: "production",
    branch: "main",
    age: { n: 2, unit: "minutes" },
  },
  {
    id: "d2",
    name: "sailor-web",
    commit: "feat: usage-based billing preview",
    state: "BUILDING",
    env: "preview",
    branch: "billing/usage",
    age: { n: 6, unit: "minutes" },
  },
  {
    id: "d3",
    name: "gateway",
    commit: "perf: cache tenant lookups per request",
    state: "READY",
    env: "production",
    branch: "main",
    age: { n: 1, unit: "hours" },
  },
  {
    id: "d4",
    name: "sailor-docs",
    commit: "docs: China billing rails",
    state: "ERROR",
    env: "preview",
    branch: "docs/cn-billing",
    age: { n: 3, unit: "hours" },
  },
  {
    id: "d5",
    name: "studio",
    commit: "chore: bump sanity to v5",
    state: "READY",
    env: "preview",
    branch: "deps/sanity",
    age: { n: 1, unit: "days" },
  },
] as const satisfies ReadonlyArray<{
  id: string;
  name: string;
  commit: string;
  state: string;
  env: "production" | "preview";
  branch: string;
  age: Age;
}>;

const KEYS = [
  {
    id: "k1",
    name: "Production gateway",
    secret: "nb_live_8f3a…c91d",
    scope: "readWrite",
    used: { n: 2, unit: "minutes" },
  },
  {
    id: "k2",
    name: "CI preview",
    secret: "nb_test_21b7…04ae",
    scope: "readOnly",
    used: { n: 1, unit: "hours" },
  },
  {
    id: "k3",
    name: "Local development",
    secret: "nb_test_9c0e…77f2",
    scope: "readOnly",
    used: { n: 6, unit: "days" },
  },
] as const satisfies ReadonlyArray<{
  id: string;
  name: string;
  secret: string;
  scope: "readWrite" | "readOnly";
  used: Age;
}>;

const RAIL = [
  { id: "overview", icon: Analytics },
  { id: "deployments", icon: Box },
  { id: "keys", icon: Key },
  { id: "domains", icon: Globe },
  { id: "settings", icon: SettingsSliders },
] as const;

function DeploymentsPanel() {
  const m = useVisualMessages().scene;
  const [query, setQuery] = React.useState("");
  const rows = DEPLOYMENTS.filter((row) =>
    `${row.name} ${row.commit} ${row.branch}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Input
          aria-label={m.searchDeployments}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={m.searchDeployments}
          prefix={<MagnifyingGlass />}
          value={query}
        />
        <Button className="hidden sm:inline-flex" prefix={<GitBranch />} variant="outline">
          main
        </Button>
        <Button prefix={<Plus />}>
          <span className="hidden sm:inline">{m.newDeployment}</span>
          <span className="sm:hidden">{m.newShort}</span>
        </Button>
      </div>
      <Table bare>
        <TableHeader>
          <TableRow>
            <TableHead>{m.deployment}</TableHead>
            <TableHead className="hidden md:table-cell">{m.environment}</TableHead>
            <TableHead className="hidden sm:table-cell">{m.branch}</TableHead>
            <TableHead className="text-end">{m.age}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    {row.name}
                    {/* The dot is decoration; the word beside it is the pack's, so it reads in the page's language. */}
                    <span className="inline-flex items-center gap-2">
                      <StatusDot decorative state={row.state} />
                      <span className="font-sans text-foreground text-sm leading-4">
                        {m.state[row.state]}
                      </span>
                    </span>
                  </span>
                  <span className="max-w-[18rem] truncate text-muted-foreground text-xs sm:max-w-sm">
                    {row.commit}
                  </span>
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <Badge variant={row.env === "production" ? "secondary" : "outline"}>
                  {m[row.env]}
                </Badge>
              </TableCell>
              <TableCell className="hidden font-mono text-muted-foreground text-xs sm:table-cell">
                {row.branch}
              </TableCell>
              <TableCell className="text-end text-muted-foreground tabular-nums">
                {formatAge(m, row.age, "ageValue")}
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 ? (
            <TableRow>
              <TableCell className="py-8 text-center text-muted-foreground" colSpan={4}>
                {fill(m.noMatch, { query })}
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </div>
  );
}

function KeysPanel() {
  const m = useVisualMessages().scene;
  const [approval, setApproval] = React.useState("on");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Switch name="home-approval" onValueChange={setApproval} value={approval}>
            <Switch.Control label={m.approvalOn} value="on" />
            <Switch.Control label={m.approvalOff} value="off" />
          </Switch>
          <span className="hidden text-muted-foreground text-xs sm:inline">{m.approvalNote}</span>
        </div>
        <Button prefix={<Plus />}>{m.createKey}</Button>
      </div>
      <Table bare>
        <TableHeader>
          <TableRow>
            <TableHead>{m.name}</TableHead>
            <TableHead className="hidden md:table-cell">{m.scope}</TableHead>
            <TableHead className="text-end">{m.lastUsed}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {KEYS.map((key) => (
            <TableRow key={key.id}>
              <TableCell>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="font-medium text-foreground">{key.name}</span>
                  <span className="flex items-center gap-1 font-mono text-muted-foreground text-xs">
                    {key.secret}
                    <CopyButton
                      showToast={false}
                      size="icon"
                      successMessage={fill(m.keyCopied, { name: key.name })}
                      tooltipText={m.copyKey}
                      value={key.secret}
                    />
                  </span>
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <Badge variant={key.scope === "readOnly" ? "outline" : "secondary"}>
                  {m[key.scope]}
                </Badge>
              </TableCell>
              <TableCell className="text-end text-muted-foreground tabular-nums">
                {formatAge(m, key.used, "ago")}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** A small product window: rail, title row with tabs, and the panel they select. */
export function ProductScene({ className }: { className?: string }) {
  const m = useVisualMessages().scene;
  const [view, setView] = React.useState<View>("deployments");
  return (
    <div
      className={cn(
        "grid overflow-hidden rounded-[var(--radius-card)] border border-border bg-card text-card-foreground shadow-ambient-md md:grid-cols-[13rem_1fr]",
        className,
      )}
    >
      <aside className="hidden flex-col gap-1 border-border border-e bg-background p-3 md:flex">
        <div className="flex items-center gap-2 px-2 pt-1 pb-4">
          <BrandMark size={18} />
          <span className="font-medium text-foreground text-sm">Acme</span>
        </div>
        {RAIL.map((item) => {
          const current = item.id === view;
          return (
            <span
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex h-8 items-center gap-2 rounded-[var(--radius-md)] px-2 text-sm",
                current ? "bg-accent text-foreground" : "text-muted-foreground",
              )}
              key={item.id}
            >
              <item.icon aria-hidden className="size-4" />
              {m.rail[item.id]}
            </span>
          );
        })}
      </aside>
      <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 font-heading text-foreground text-xl tracking-heading">
            {m.rail[view]}
          </h2>
          <Tabs
            aria-label={m.view}
            selected={view}
            setSelected={(value) => setView(value as View)}
            size="sm"
            tabs={[
              { title: m.rail.deployments, value: "deployments" },
              { title: m.rail.keys, value: "keys" },
            ]}
          />
        </div>
        {view === "deployments" ? <DeploymentsPanel /> : <KeysPanel />}
      </div>
    </div>
  );
}

/**
 * The nine languages as one row of options, directly above the scene they act
 * on. It drives the same state as the header crumb and the `L` key, so the
 * three always agree.
 */
export function LanguageStrip() {
  const m = useVisualMessages().strip;
  const locale = useSiteLocale();
  const { active, select } = useDesignLanguage();
  const { resolvedTheme } = useTheme();
  const mounted = useMounted();
  const mode: Mode = mounted && resolvedTheme === "dark" ? "dark" : "light";
  const current = LANGUAGES.find((language) => language.id === active) ?? LANGUAGES[0];
  const tagline = current ? languageTagline(current, locale) : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="m-0 text-muted-foreground text-sm">
          <span className="font-medium text-foreground">{current?.name}</span>
          {/* The same tagline the header's language menu shows, in its language. */}
          {tagline ? (
            <span lang={tagline.english ? "en" : undefined}> — {tagline.text}</span>
          ) : null}
        </p>
        <p className="m-0 hidden items-center gap-1.5 text-muted-foreground text-sm sm:flex">
          {rich(m.same, { count: LANGUAGES.length, key: <Kbd small>L</Kbd> })}
        </p>
      </div>
      <fieldset className="-mx-4 flex min-w-0 gap-2 border-0 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        <legend className="sr-only">{m.legend}</legend>
        {LANGUAGES.map((language) => {
          const selected = language.id === active;
          return (
            <button
              aria-pressed={selected}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-sm transition-colors duration-micro",
                selected
                  ? "border-foreground bg-accent text-foreground"
                  : "border-border text-neutral-11 hover:border-input hover:text-foreground",
              )}
              key={language.id}
              onClick={() => select(language.id)}
              type="button"
            >
              <PaletteDots id={language.id} mode={mode} />
              {language.shortName}
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}

/** The mode the scales and dots render for; light until the stored theme is known. */
function useMode(): Mode {
  const { resolvedTheme } = useTheme();
  const mounted = useMounted();
  return mounted && resolvedTheme === "dark" ? "dark" : "light";
}

// ─── Install line ───────────────────────────────────────────────────────────

/** One command, one button that says Copy and then Copied, and a live region that says so too. */
export function InstallLine({ command }: { command: string }) {
  const m = useVisualMessages().install;
  const { copied, copy } = useCopy();
  const done = copied === command;
  return (
    <div className="flex h-12 items-center gap-2 rounded-[var(--radius-md)] border border-border bg-background pe-1.5 ps-4">
      {/* Code reads left to right in an RTL page too, prompt first. */}
      <code
        className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-foreground text-sm"
        dir="ltr"
      >
        <span aria-hidden className="select-none pe-2 text-muted-foreground">
          $
        </span>
        {command}
      </code>
      <Button
        aria-label={done ? m.copied : fill(m.copyCommand, { command })}
        onClick={() => copy(command, command)}
        prefix={done ? <Check /> : <Copy />}
        size="sm"
        variant={done ? "secondary" : "default"}
      >
        {done ? m.copied : m.copy}
      </Button>
      <span aria-live="polite" className="sr-only">
        {done ? m.announced : ""}
      </span>
    </div>
  );
}

// ─── Ecosystem tabs ─────────────────────────────────────────────────────────

/**
 * One tab per product, each with what it is, how finished it is and why, the
 * way in, and a working preview. Panels mount when chosen, so the template
 * frame loads and the MCP call becomes possible only on their own tabs.
 *
 * The items arrive already in the page's language (`localizeEcosystemItem`);
 * one whose translation is out of date says so with the English marker.
 */
export function EcosystemTabs({
  items,
  iconCount,
  label,
}: {
  items: readonly (EcosystemItem & { english?: boolean })[];
  iconCount: number;
  label: string;
}) {
  const [value, setValue] = React.useState(items[0]?.id ?? "");
  return (
    <Tabs onValueChange={setValue} value={value} variant="line">
      <TabsList aria-label={label} className="w-full justify-start">
        {items.map((item) => (
          <TabsTrigger key={item.id} value={item.id}>
            {tabLabel(item)}
          </TabsTrigger>
        ))}
      </TabsList>
      {items.map((item) => (
        <TabsContent
          className="mt-8 text-base motion-safe:transition-[opacity,translate] motion-safe:duration-flow motion-safe:ease-out motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0"
          key={item.id}
          value={item.id}
        >
          <ProductPanel iconCount={iconCount} item={item} />
        </TabsContent>
      ))}
    </Tabs>
  );
}

function ProductAction({ item }: { item: EcosystemItem }) {
  const locale = useSiteLocale();
  const m = useVisualMessages().product;
  const shell = shellMessages(locale);
  if (!item.href) return null;
  const label = item.action ?? fill(m.open, { name: item.name });
  if (item.external) {
    return (
      <ButtonLink
        href={item.href}
        rel="noreferrer"
        suffix={<ArrowUpRight />}
        target="_blank"
        variant="outline"
      >
        {label}
      </ButtonLink>
    );
  }
  // A page with no version in the language being read keeps its English URL.
  const english = locale !== "en" && !isTranslated(item.href);
  return (
    <Button asChild variant="outline">
      <Link href={item.href} hrefLang={english ? "en" : undefined}>
        {label}
        {english ? <EnglishMark label={shell.english.link} /> : null}
        <ArrowRight aria-hidden className="rtl:-scale-x-100" />
      </Link>
    </Button>
  );
}

function ProductPanel({
  item,
  iconCount,
}: {
  item: EcosystemItem & { english?: boolean };
  iconCount: number;
}) {
  const locale = useSiteLocale();
  const m = useVisualMessages();
  const shell = shellMessages(locale);
  const id = item.id as EcosystemProductId;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
      <div className="flex flex-col gap-4 lg:pt-2" lang={item.english ? "en" : undefined}>
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge label={shell.status[item.status]} status={item.status} />
          {item.tagline ? (
            <span className="text-muted-foreground text-sm">{item.tagline}</span>
          ) : null}
          {item.english ? <EnglishMark label={shell.english.link} /> : null}
        </div>
        <h3 className="m-0 text-2xl text-foreground leading-heading tracking-heading">
          {item.name}
        </h3>
        <p className="m-0 text-neutral-11">{item.summary}</p>
        <p className="m-0 text-muted-foreground text-sm">
          <span className="text-foreground">
            {fill(m.product.why, { status: shell.status[item.status].toLowerCase() })}
          </span>{" "}
          {item.basis}
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          <ProductAction item={item} />
        </div>
      </div>
      <figure className="m-0 flex min-w-0 flex-col gap-2.5">
        <div className="relative flex min-w-0 flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-background lg:min-h-[26rem]">
          <Preview iconCount={iconCount} id={id} />
        </div>
        <figcaption className="m-0 text-muted-foreground text-xs">
          <span className="font-medium text-foreground">{m.product.live}</span>{" "}
          {caption(m.captions, id, iconCount)}
        </figcaption>
      </figure>
    </div>
  );
}

function caption(
  captions: VisualMessages["captions"],
  id: EcosystemProductId,
  iconCount: number,
): string {
  switch (id) {
    case "studio":
      return captions.studio;
    case "palette":
      return captions.palette;
    case "icons":
      return fill(captions.icons, { shown: SAMPLE_ICONS.length, total: iconCount });
    case "motion-lab":
      return captions.motionLab;
    case "templates":
      return captions.templates;
    case "mcp":
      return captions.mcp;
    case "token-export":
      return captions.tokenExport;
  }
}

function Preview({ id, iconCount }: { id: EcosystemProductId; iconCount: number }) {
  switch (id) {
    case "studio":
      return <StudioPreview />;
    case "palette":
      return <PalettePreview />;
    case "icons":
      return <IconBoxPreview iconCount={iconCount} />;
    case "motion-lab":
      return <MotionPreview />;
    case "templates":
      return <TemplatesPreview />;
    case "mcp":
      return <McpPreview />;
    case "token-export":
      return <TokenExportPreview />;
  }
}

// ─── Studio ─────────────────────────────────────────────────────────────────

const MEMBERS = [
  { name: "Mara Ito", role: "owner" },
  { name: "Dev Patel", role: "admin" },
  { name: "Lena Brandt", role: "member" },
] as const;

function StudioPreview() {
  const m = useVisualMessages().studio;
  const { active, select } = useDesignLanguage();
  const mode = useMode();
  return (
    <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
      <ToggleGroup
        aria-label={m.languages}
        className="grid w-full grid-cols-3 gap-1 rounded-[var(--radius-md)] p-1"
        onValueChange={(next) => {
          if (typeof next === "string" && next !== "") select(next);
        }}
        type="single"
        value={active}
      >
        {LANGUAGES.map((language) => (
          <ToggleGroupItem
            className="h-8 min-w-0 justify-start gap-2 px-2 text-xs"
            key={language.id}
            value={language.id}
          >
            {/* On a phone the name needs the room; the dots return from sm up. */}
            <PaletteDots className="hidden sm:flex" id={language.id} mode={mode} />
            <span className="truncate">{language.shortName}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {/* Fixture copy, like the scene above: it is here to wear the language. */}
      <div className="flex flex-1 flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="font-medium text-foreground text-sm">{m.invite}</span>
            <span className="text-muted-foreground text-xs">{m.seats}</span>
          </div>
          <Badge size="sm" variant="secondary">
            Pro
          </Badge>
        </div>
        <div className="flex gap-2">
          <Input aria-label={m.email} placeholder="name@company.com" type="email" />
          <Button>{m.inviteButton}</Button>
        </div>
        <ul className="m-0 flex list-none flex-col gap-2.5 border-border border-t p-0 pt-3">
          {MEMBERS.map((member) => (
            <li className="flex items-center gap-2.5" key={member.name}>
              <Avatar size="sm" username={member.name} />
              <span className="min-w-0 flex-1 truncate text-foreground text-sm">{member.name}</span>
              <span className="text-muted-foreground text-xs">{m[member.role]}</span>
            </li>
          ))}
        </ul>
      </div>
      <CommandLine command={`npx create-sailor@latest my-app --preset ${active}`} />
    </div>
  );
}

// ─── Palette ────────────────────────────────────────────────────────────────

/**
 * Two decimals like the Palette page, cut rather than rounded: 6.996 must not
 * read "7.00:1" next to an AA grade.
 */
function ratioLabel(ratio: number): string {
  return (Math.floor(ratio * 100) / 100).toFixed(2);
}

function grade(ratio: number, below: string): string {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  return below;
}

function PalettePreview() {
  const m = useVisualMessages().palette;
  const mode = useMode();
  const [hue, setHue] = React.useState(255);
  const steps = React.useMemo(
    () => generateScale(oklchToHex({ l: 0.6, c: 0.16, h: hue }), mode),
    [hue, mode],
  );
  const hex = (step: number) => steps[step - 1]?.hex ?? "";
  const pairs = [
    { text: 12, on: 2 },
    { text: 11, on: 2 },
  ].map((pair) => ({ ...pair, ratio: wcagContrast(hex(pair.text), hex(pair.on)) }));

  return (
    <div className="flex flex-1 flex-col gap-5 p-4 sm:p-5">
      <Slider
        formatValue={(value) => `${value}°`}
        label={m.hue}
        max={360}
        min={0}
        onValueChange={setHue}
        step={1}
        value={hue}
      />
      <ol
        aria-label={fill(m.steps, { mode: m[mode] })}
        className="m-0 grid list-none grid-cols-12 gap-1 p-0"
      >
        {steps.map((step) => (
          <li className="flex min-w-0 flex-col items-center gap-1.5" key={step.step}>
            <span
              aria-hidden
              className="h-12 w-full rounded-[var(--radius-sm)] border border-border"
              style={{ backgroundColor: step.hex }}
            />
            <span className="font-mono text-muted-foreground text-xs tabular-nums">
              {step.step}
            </span>
            <span className="sr-only">
              {step.role}, {step.hex}
            </span>
          </li>
        ))}
      </ol>
      <div
        className="flex flex-col gap-1 rounded-[var(--radius-md)] border p-3"
        style={{ backgroundColor: hex(2), borderColor: hex(6) }}
      >
        <span className="font-medium text-sm" style={{ color: hex(12) }}>
          {m.sample}
        </span>
        <span className="text-xs" style={{ color: hex(11) }}>
          {m.sampleNote}
        </span>
      </div>
      <dl className="m-0 mt-auto grid grid-cols-2 gap-3">
        {pairs.map((pair) => (
          <div className="flex flex-col gap-1 border-border border-t pt-2" key={pair.text}>
            <dt className="text-muted-foreground text-xs">
              {fill(m.pair, { text: pair.text, on: pair.on })}
            </dt>
            <dd className="m-0 flex items-baseline gap-2 text-foreground text-sm tabular-nums">
              {ratioLabel(pair.ratio)}:1
              <span className="text-muted-foreground text-xs">{grade(pair.ratio, m.below)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// ─── IconBox ────────────────────────────────────────────────────────────────

/** Named imports, not the namespace: the home page should not ship every icon. */
const SAMPLE_ICONS = Object.entries({
  Bell,
  Bookmark,
  Box,
  Calendar,
  Camera,
  ChartBarMiddle,
  Check,
  Clock,
  Cloud,
  Code,
  Command,
  Compass,
  Copy,
  CreditCard,
  Database,
  Download,
  Envelope,
  Eye,
  Filter,
  Flag,
  Globe,
  Heart,
  Home,
  Inbox,
  Key,
  Layers,
  Lightning,
  LogoGithub,
  MagnifyingGlass,
  Menu,
  Message,
  Moon,
  Pencil,
  Play,
  Robot,
  Share,
  Shield,
  Sparkles,
  Star,
  Sun,
  Tag,
  Target,
  Terminal,
  Trash,
  User,
  Users,
  Warning,
  Webhook,
});

function IconBoxPreview({ iconCount }: { iconCount: number }) {
  const m = useVisualMessages().icons;
  const [query, setQuery] = React.useState("");
  const [pointed, setPointed] = React.useState<string | null>(null);
  const { copied, copy } = useCopy();
  const needle = query.trim().toLowerCase();
  const shown = SAMPLE_ICONS.filter(([name]) => name.toLowerCase().includes(needle));
  const readout = copied ?? pointed;

  return (
    <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
      <Input
        aria-label={m.search}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={fill(m.placeholder, { shown: SAMPLE_ICONS.length, total: iconCount })}
        prefix={<MagnifyingGlass />}
        value={query}
      />
      {shown.length > 0 ? (
        <ul className="m-0 grid list-none auto-rows-min grid-cols-6 gap-1 p-0 sm:grid-cols-8">
          {shown.map(([name, Icon]) => (
            <li key={name}>
              <Button
                aria-label={fill(m.copy, { name })}
                className="w-full text-neutral-11"
                onBlur={() => setPointed(null)}
                onClick={() => copy(`<${name} />`, name)}
                onFocus={() => setPointed(name)}
                onMouseEnter={() => setPointed(name)}
                onMouseLeave={() => setPointed(null)}
                shape="square"
                variant="ghost"
              >
                {copied === name ? (
                  <Check aria-hidden className="size-4" />
                ) : (
                  <Icon aria-hidden className="size-4" />
                )}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 py-6 text-center text-muted-foreground text-sm">
          {fill(m.none, { query, total: iconCount })}
        </p>
      )}
      <p
        className="m-0 mt-auto truncate border-border border-t pt-3 font-mono text-muted-foreground text-xs"
        dir="ltr"
      >
        {readout ? (
          <>
            <span className="text-foreground">{copied ? m.copied : `<${readout} />`}</span>
            {copied ? ` <${copied} />` : ` · import { ${readout} } from "@nebutra/icons"`}
          </>
        ) : (
          // The line is set left to right for the code it shows; the hint is prose.
          <span dir="auto">{m.hint}</span>
        )}
      </p>
      <span aria-live="polite" className="sr-only">
        {copied ? fill(m.announced, { name: copied }) : ""}
      </span>
    </div>
  );
}

// ─── Motion Lab ─────────────────────────────────────────────────────────────

const MOTION_PRESETS = ["emerge", "fadeUp", "scale", "flow"] as const;
type MotionPreset = (typeof MOTION_PRESETS)[number];

function Tile() {
  return (
    <div className="flex h-16 flex-col justify-end gap-1.5 rounded-[var(--radius-md)] border border-border bg-card p-2.5">
      <span className="h-1.5 w-2/3 rounded-full bg-neutral-6" />
      <span className="h-1.5 w-1/3 rounded-full bg-neutral-4" />
    </div>
  );
}

function MotionPreview() {
  const m = useVisualMessages().motion;
  const mounted = useMounted();
  const reduced = usePrefersReducedMotion();
  const [preset, setPreset] = React.useState<MotionPreset>("emerge");
  const [run, setRun] = React.useState(0);
  const tiles = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={m.preset}
          mono
          onValueChange={(next) => {
            setPreset(next);
            setRun((count) => count + 1);
          }}
          options={MOTION_PRESETS}
          value={preset}
        />
        <Button
          onClick={() => setRun((count) => count + 1)}
          prefix={<Play />}
          size="sm"
          variant="outline"
        >
          {m.replay}
        </Button>
      </div>
      <div className="flex flex-1 flex-col justify-center rounded-[var(--radius-md)] bg-muted/40 p-4">
        {/* Client-only: AnimateIn's server markup differs from its first client frame. */}
        {mounted ? (
          <AnimateInGroup
            className="grid grid-cols-3 gap-2"
            key={`${preset}-${run}`}
            stagger="normal"
          >
            {tiles.map((tile) => (
              <AnimateIn key={tile} preset={preset}>
                <Tile />
              </AnimateIn>
            ))}
          </AnimateInGroup>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {tiles.map((tile) => (
              <Tile key={tile} />
            ))}
          </div>
        )}
      </div>
      <code className="font-mono text-muted-foreground text-xs">
        <span dir="ltr">{`<AnimateInGroup stagger="normal"> … <AnimateIn preset="${preset}">`}</span>
      </code>
      {reduced ? (
        <p className="m-0 rounded-[var(--radius-md)] bg-muted px-3 py-2 text-muted-foreground text-xs">
          {m.reduced}
        </p>
      ) : null}
    </div>
  );
}

// ─── Templates ──────────────────────────────────────────────────────────────

const FRAME_WIDTH = 1280;
const FRAME_HEIGHT = 800;
const TEMPLATE_PICKS = TEMPLATES.slice(0, 3);

function TemplatesPreview() {
  const m = useVisualMessages().templates;
  const locale = useSiteLocale();
  const shell = shellMessages(locale);
  const [slug, setSlug] = React.useState(TEMPLATE_PICKS[0]?.slug ?? "");
  const { active } = useDesignLanguage();
  const mode = useMode();
  const [direction] = useDocumentDirection();
  const box = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(0);
  const template = TEMPLATE_PICKS.find((entry) => entry.slug === slug);
  const href = `/templates/${slug}`;
  const english = locale !== "en" && !isTranslated(href);

  React.useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / FRAME_WIDTH);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-border border-b px-3 py-2">
        <ToggleGroup
          aria-label={m.label}
          className="gap-0.5 rounded-[var(--radius-md)] p-0.5"
          onValueChange={(next) => {
            if (typeof next === "string" && next !== "") setSlug(next);
          }}
          type="single"
          value={slug}
        >
          {TEMPLATE_PICKS.map((entry) => (
            <ToggleGroupItem className="h-7 px-2.5 text-xs" key={entry.slug} value={entry.slug}>
              {entry.title}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Link
          className="inline-flex items-center gap-1.5 text-muted-foreground text-xs underline decoration-border underline-offset-4 transition-colors duration-micro hover:text-foreground hover:decoration-foreground"
          href={href}
          hrefLang={english ? "en" : undefined}
        >
          {fill(m.open, { title: template?.title ?? m.label })}
          {english ? <EnglishMark label={shell.english.link} /> : null}
        </Link>
      </div>
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted/40" ref={box}>
        {/* Shown, not used: the frame is inert so a tab never lands inside it. */}
        <div
          className="absolute start-0 top-0 origin-top-left rtl:origin-top-right"
          inert
          style={{ width: FRAME_WIDTH, height: FRAME_HEIGHT, transform: `scale(${scale})` }}
        >
          {scale > 0 && template ? (
            <iframe
              className="size-full border-0 bg-background"
              // A new look is a new document: the frame reloads so its boot script applies it.
              key={`${slug}-${active}-${mode}-${direction}`}
              loading="lazy"
              src={previewHref(slug)}
              tabIndex={-1}
              title={fill(m.frame, { title: template.title })}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

// ─── MCP server ─────────────────────────────────────────────────────────────

const MCP_PROTOCOL = "2025-06-18";

/** The requests an agent's client makes before it can call anything, in order. */
const MCP_HANDSHAKE = [
  { method: "initialize", does: "initialize" },
  { method: "notifications/initialized", does: "initialized" },
  { method: "tools/list", does: "toolsList" },
] as const;

interface McpStep {
  method: string;
  status: number;
}

type McpRun =
  | { phase: "idle" }
  | { phase: "running" }
  | { phase: "done"; tools: McpTool[] }
  | { phase: "failed"; reason: string };

function McpPreview() {
  const m = useVisualMessages().mcp;
  const mounted = useMounted();
  const [run, setRun] = React.useState<McpRun>({ phase: "idle" });
  const [steps, setSteps] = React.useState<McpStep[]>([]);

  const listTools = async () => {
    setRun({ phase: "running" });
    setSteps([]);
    let session: string | null = null;
    const post = async (method: string, body: object) => {
      const response = await fetch("/mcp", {
        method: "POST",
        headers: {
          accept: "application/json, text/event-stream",
          "content-type": "application/json",
          ...(method === "initialize" ? {} : { "mcp-protocol-version": MCP_PROTOCOL }),
          ...(session ? { "mcp-session-id": session } : {}),
        },
        body: JSON.stringify({ jsonrpc: "2.0", method, ...body }),
      });
      setSteps((done) => [...done, { method, status: response.status }]);
      return response;
    };
    const reply = async (response: Response, id: number, method: string) => {
      if (!response.ok) throw new Error(fill(m.httpError, { method, status: response.status }));
      const read = readMcpReply(await response.text(), response.headers.get("content-type"), id);
      if (!read.ok) throw new Error(`${method}: ${read.error}`);
      return read.result;
    };

    try {
      const init = await post("initialize", {
        id: 1,
        params: {
          protocolVersion: MCP_PROTOCOL,
          capabilities: {},
          clientInfo: { name: "design-site-home", version: "1" },
        },
      });
      session = init.headers.get("mcp-session-id");
      await reply(init, 1, "initialize");
      await post("notifications/initialized", {});
      const list = await post("tools/list", { id: 2, params: {} });
      setRun({ phase: "done", tools: mcpTools(await reply(list, 2, "tools/list")) });
    } catch (error) {
      setRun({
        phase: "failed",
        reason: error instanceof Error ? error.message : m.incomplete,
      });
    }
  };

  const origin = mounted ? window.location.origin : "";

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <code className="min-w-0 truncate font-mono text-foreground text-xs" dir="ltr">
          POST {origin}/mcp
        </code>
        <Button
          loading={run.phase === "running"}
          onClick={listTools}
          prefix={<Robot />}
          size="sm"
          variant="outline"
        >
          {m.list}
        </Button>
      </div>
      <ol
        aria-label={m.requests}
        className="m-0 flex list-none flex-col divide-y divide-border border-border border-y p-0"
      >
        {MCP_HANDSHAKE.map((request, index) => {
          const step = steps.find((entry) => entry.method === request.method);
          return (
            <li
              className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-baseline gap-x-3 py-2.5"
              key={request.method}
            >
              <span className="font-mono text-muted-foreground text-xs tabular-nums">
                {index + 1}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-mono text-foreground text-xs">
                  <span dir="ltr">{request.method}</span>
                </span>
                <span className="text-muted-foreground text-xs">{m[request.does]}</span>
              </span>
              <span className="font-mono text-muted-foreground text-xs tabular-nums">
                {step ? `HTTP ${step.status}` : run.phase === "running" ? m.waiting : m.notSent}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        {run.phase === "idle" ? (
          <p className="m-0 text-muted-foreground text-sm">{m.idle}</p>
        ) : null}
        {run.phase === "done" ? (
          <>
            <span className="text-muted-foreground text-xs">
              {fill(run.tools.length === 1 ? m.toolOne : m.toolMany, { count: run.tools.length })}
            </span>
            <ul className="m-0 flex list-none flex-col divide-y divide-border p-0">
              {run.tools.map((tool) => (
                <li className="flex flex-col gap-0.5 py-2" key={tool.name}>
                  <span className="font-mono text-foreground text-xs">{tool.name}</span>
                  {tool.description ? (
                    <span className="line-clamp-1 text-muted-foreground text-xs">
                      {tool.description}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {run.phase === "failed" ? (
          <p className="m-0 rounded-[var(--radius-md)] bg-muted px-3 py-2 text-muted-foreground text-sm">
            {fill(m.failed, { reason: run.reason })}
          </p>
        ) : null}
      </div>
      <span aria-live="polite" className="sr-only">
        {run.phase === "done"
          ? fill(m.listed, { count: run.tools.length })
          : run.phase === "failed"
            ? run.reason
            : ""}
      </span>
    </div>
  );
}

// ─── Token export ───────────────────────────────────────────────────────────

const TOKEN_NAMES = [
  "background",
  "foreground",
  "primary",
  "primary-foreground",
  "muted",
  "border",
  "ring",
  "radius",
] as const;

/** Literal classes, so Tailwind sees each one; the radius has no swatch. */
const SWATCH: Partial<Record<(typeof TOKEN_NAMES)[number], string>> = {
  background: "bg-background",
  foreground: "bg-foreground",
  primary: "bg-primary",
  "primary-foreground": "bg-primary-foreground",
  muted: "bg-muted",
  border: "bg-border",
  ring: "bg-ring",
};

function subscribeLook(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-brand", "style"],
  });
  return () => observer.disconnect();
}

/** One string, so the store compares by value and re-renders only on a real change. */
function readLook(): string {
  const style = getComputedStyle(document.documentElement);
  return TOKEN_NAMES.map((name) => style.getPropertyValue(`--${name}`).trim()).join("|");
}

const FORMATS = ["CSS", "JSON"] as const;

function TokenExportPreview() {
  const m = useVisualMessages().tokens;
  const look = React.useSyncExternalStore(subscribeLook, readLook, () => "");
  const { active } = useDesignLanguage();
  const mode = useMode();
  const [format, setFormat] = React.useState<(typeof FORMATS)[number]>("CSS");
  const values = look.split("|");
  const name = LANGUAGES.find((language) => language.id === active)?.name ?? active;
  const label = `${name}, ${mode}`;
  const file =
    look === ""
      ? ""
      : format === "CSS"
        ? [
            `/* ${label} */`,
            ":root {",
            ...TOKEN_NAMES.map((token, index) => `  --${token}: ${values[index] ?? ""};`),
            "}",
          ].join("\n")
        : JSON.stringify(
            {
              language: active,
              mode,
              tokens: Object.fromEntries(
                TOKEN_NAMES.map((token, index) => [token, values[index] ?? ""]),
              ),
            },
            null,
            2,
          );

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
      <ul className="m-0 grid list-none grid-cols-4 gap-x-2 gap-y-3 p-0 sm:grid-cols-7">
        {TOKEN_NAMES.map((token) =>
          SWATCH[token] ? (
            <li className="flex min-w-0 flex-col gap-1.5" key={token}>
              <span
                aria-hidden
                className={cn("h-8 rounded-[var(--radius-sm)] border border-border", SWATCH[token])}
              />
              <span className="truncate font-mono text-muted-foreground text-xs">{token}</span>
            </li>
          ) : null,
        )}
      </ul>
      <div className="flex items-center justify-between gap-3">
        <Segmented label={m.format} onValueChange={setFormat} options={FORMATS} value={format} />
        <CopyButton
          showToast={false}
          size="icon"
          successMessage={m.copied}
          tooltipText={fill(m.copyAs, { format })}
          value={file}
        />
      </div>
      <pre
        className="m-0 min-h-0 flex-1 overflow-auto rounded-[var(--radius-md)] bg-muted/40 p-3 font-mono text-foreground text-xs leading-relaxed"
        dir="ltr"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region has to be reachable by keyboard.
        tabIndex={0}
      >
        <code>{file || " "}</code>
      </pre>
      <p className="m-0 text-muted-foreground text-xs">{m.note}</p>
    </div>
  );
}
