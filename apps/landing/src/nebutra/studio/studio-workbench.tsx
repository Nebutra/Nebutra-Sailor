"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clipboard,
  Moon,
  MagnifyingGlass as Search,
  Sparkles,
  Sun,
} from "@nebutra/icons";
import { LANGUAGE_REGISTRY } from "@nebutra/theme/languages";
import { PRESET_BASES, type Preset, type PresetBase, parsePreset } from "@nebutra/tokens/preset";
import {
  Badge,
  Button,
  ButtonLink,
  Checkbox,
  CopyButton,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsList,
  TabsTrigger,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import {
  type CSSProperties,
  memo,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CONSENT_SLOT_ID } from "@/components/cookie-consent-banner";
import { type PreviewCarrier, paintedCarrierForPreset } from "@/lib/preset-carrier";
import { writePresetCookie } from "@/lib/preset-cookie";
import { ACME_SITE } from "@/nebutra/routes";
import type { CatalogFilter } from "./frame-protocol";
import { YourPresets } from "./studio-account";
import { changedKnobs, StudioKnobs } from "./studio-knobs";
import { applyCommand, presetArgument, pullCommand, StudioOutput } from "./studio-output";
import type { ThemeMode, TokenRow } from "./theme-token-data";

/**
 * Sailor Studio — where a project's look is chosen (ADR 2026-09-27 Sailor
 * Studio). Three steps, one question each: choose a look, adjust it, apply
 * it. The apply command is always on screen (the bar under the canvas), so the
 * goal is never below the fold. The artboard is painted by the same resolver
 * and emitter the project build uses, so what it shows is what
 * `nebutra apply --preset` produces.
 */

const LazyCatalogPane = dynamic(() => import("./studio-catalog").then((mod) => mod.CatalogPane), {
  ssr: false,
});

type PreviewSuite = "dashboard" | "pricing" | "forms" | "ai-chat" | "components";
type Step = "look" | "adjust" | "apply";

/** The Components view's filter — what the catalog frame is asked to show. */
interface CatalogView {
  category: CatalogFilter;
  query: string;
  entry: string | null;
  setCategory: (category: CatalogFilter) => void;
  setQuery: (query: string) => void;
  setEntry: (entry: string | null) => void;
}
type ViewportId = "1440x1024" | "1280x800" | "390x844";

const VIEWPORT_SPEC: Record<
  ViewportId,
  { width: number; height: number; labelKey: "desktop" | "laptop" | "phone" }
> = {
  "1440x1024": { width: 1440, height: 1024, labelKey: "desktop" },
  "1280x800": { width: 1280, height: 800, labelKey: "laptop" },
  "390x844": { width: 390, height: 844, labelKey: "phone" },
};

/** Real pages first — the result is legible at a glance. The catalog is last. */
const SUITE_IDS: readonly PreviewSuite[] = [
  "dashboard",
  "pricing",
  "forms",
  "ai-chat",
  "components",
];

const SUITE_LABEL_KEY: Record<
  PreviewSuite,
  "dashboard" | "pricing" | "forms" | "aiChat" | "components"
> = {
  dashboard: "dashboard",
  pricing: "pricing",
  forms: "forms",
  "ai-chat": "aiChat",
  components: "components",
};

const STEP_IDS: readonly Step[] = ["look", "adjust", "apply"];

/** Internal query params added by agent review links — never copied into share URLs. */
const INTERNAL_QUERY_PARAMS = ["proposed", "from"] as const;

/** Debounce for URL replaceState + cookie writes to prevent Safari's 100-calls/30s SecurityError. */
const PERSIST_DEBOUNCE_MS = 250;

/**
 * Variables the output panel reports and grades. They are the carrier's own
 * names, read from the artboard's computed style rather than re-derived.
 */
const INSPECTED_VARS = [
  "--primary",
  "--primary-foreground",
  "--background",
  "--foreground",
  "--card",
  "--muted",
  "--muted-foreground",
  "--border",
  "--ring",
] as const;

const LANGUAGES = new Map(LANGUAGE_REGISTRY.languages.map((lang) => [lang.id, lang]));
const languageName = (id: string) => LANGUAGES.get(id)?.name ?? id;

/** Each base design language's native default color mode. */
export function defaultModeForBase(base: PresetBase): ThemeMode {
  return LANGUAGES.get(base)?.darkDefault ? "dark" : "light";
}

/** Mode to open a preset in: explicit preset.mode wins, else the language's darkDefault. */
export function resolveModeForPreset(preset: Preset): ThemeMode {
  if (preset.mode === "light" || preset.mode === "dark") return preset.mode;
  return defaultModeForBase(preset.base);
}

/** Build a clean shareable Studio URL without internal review params (`?proposed=1`, `?from=...`). */
export function buildShareUrl(baseHref: string, preset: Preset): string {
  const url = new URL(baseHref);
  for (const param of INTERNAL_QUERY_PARAMS) {
    url.searchParams.delete(param);
  }
  const plainFactory = preset.base === "factory" && Object.keys(preset).length === 1;
  if (plainFactory) url.searchParams.delete("preset");
  else url.searchParams.set("preset", presetArgument(preset));
  return url.toString();
}

/** Each thumbnail wears its own language, scoped to its own class. */
const thumbClass = (id: PresetBase) => `studio-thumb-${id}`;
const THUMB_CSS = PRESET_BASES.map(
  (id) => paintedCarrierForPreset({ base: id }, `.${thumbClass(id)}`).css,
).join("\n");

/** Mounted once at the workbench root so Look ↔ Adjust never re-parses all 9 skin sheets. */
const ThumbStyles = memo(function ThumbStyles() {
  return <style data-studio-thumbs="">{THUMB_CSS}</style>;
});

/** A miniature page in the language: heading face, surfaces, radius, the action fill. */
const LanguageThumb = memo(function LanguageThumb({
  id,
  mode,
}: {
  id: PresetBase;
  mode: ThemeMode;
}) {
  return (
    <div
      aria-hidden="true"
      data-brand="studio"
      data-mode={mode}
      className={cn(
        "studio-thumb",
        thumbClass(id),
        "pointer-events-none flex h-20 flex-col gap-1.5 overflow-hidden bg-background p-2.5 text-foreground",
        mode === "dark" ? "dark" : "light",
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className="font-semibold text-2xs leading-none"
          style={{ fontFamily: "var(--font-heading, var(--font-sans))" }}
        >
          Aa
        </span>
        <span className="h-1 w-7 rounded-full bg-muted-foreground/30" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-1 rounded-[max(2px,calc(var(--radius-md)-2px))] border border-border bg-card px-1.5">
        <span className="h-1 w-3/4 rounded-full bg-foreground/70" />
        <span className="h-1 w-1/2 rounded-full bg-muted-foreground/40" />
      </div>
      <div className="flex gap-1">
        <span className="h-3.5 flex-1 rounded-[var(--radius-sm)] bg-primary" />
        <span className="h-3.5 flex-1 rounded-[var(--radius-sm)] border border-border bg-secondary" />
      </div>
    </div>
  );
});

function LookStep({
  base,
  mode,
  onSelect,
}: {
  base: PresetBase;
  mode: ThemeMode;
  onSelect: (base: PresetBase) => void;
}) {
  const t = useTranslations("sailorStudio");
  const [query, setQuery] = useState("");
  const bases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRESET_BASES.filter((id) => {
      if (!q) return true;
      const lang = LANGUAGES.get(id);
      return `${id} ${lang?.name ?? ""} ${lang?.description ?? ""}`.toLowerCase().includes(q);
    });
  }, [query]);

  return (
    <div className="grid gap-3">
      <Input
        aria-label={t("aria.searchLanguages")}
        placeholder={t("look.searchPlaceholder")}
        value={query}
        onValueChange={setQuery}
        prefix={<Search className="size-4" />}
        size="sm"
      />
      <div className="grid grid-cols-2 gap-2.5">
        {bases.map((id) => {
          const lang = LANGUAGES.get(id);
          const active = id === base;
          return (
            <Button
              key={id}
              type="button"
              variant="ghost"
              aria-pressed={active}
              onClick={() => onSelect(id)}
              className={cn(
                "block h-auto w-full min-w-0 overflow-hidden whitespace-normal rounded-[var(--radius-lg)] border p-0 text-left font-normal transition-[border-color,box-shadow] duration-micro ease-out",
                "hover:bg-transparent hover:shadow-ambient-sm",
                active
                  ? "border-foreground ring-1 ring-foreground"
                  : "border-border hover:border-muted-foreground/50",
              )}
            >
              <LanguageThumb id={id} mode={mode} />
              <div className="flex items-start justify-between gap-2 border-border/70 border-t px-2.5 py-2">
                <div className="min-w-0">
                  <div className="truncate font-medium text-foreground text-xs">
                    {lang?.name ?? id}
                  </div>
                  <div className="truncate text-2xs text-muted-foreground">
                    {lang?.tagline ?? lang?.description}
                  </div>
                </div>
                {active ? (
                  <span className="grid size-4 shrink-0 place-items-center rounded-full bg-foreground text-background">
                    <Check className="size-2.5" />
                  </span>
                ) : null}
              </div>
            </Button>
          );
        })}
      </div>
      {bases.length === 0 ? (
        <p className="text-muted-foreground text-xs">{t("look.empty", { query })}</p>
      ) : null}
    </div>
  );
}

/** The goal, always on screen: what you have, the command, share, see it live. */
function ApplyBar({
  preset,
  shareUrl,
  siteUrl,
}: {
  preset: Preset;
  shareUrl: string;
  siteUrl: string;
}) {
  const t = useTranslations("sailorStudio");
  const command = applyCommand(preset);
  const changes = changedKnobs(preset);
  return (
    <div className="studio-apply-bar flex min-w-0 items-center gap-3 border-border/80 border-t bg-card px-3 py-2.5 sm:px-4">
      <div className="studio-apply-summary min-w-0 shrink-0">
        <div className="font-medium text-foreground text-xs">{languageName(preset.base)}</div>
        <div className="text-2xs text-muted-foreground tabular-nums">
          {changes === 0 ? t("applyBar.asDesigned") : t("applyBar.changes", { count: changes })}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-[var(--radius-md)] border border-border bg-background py-1 pr-1 pl-3">
        <span aria-hidden="true" className="select-none font-mono text-2xs text-muted-foreground">
          $
        </span>
        <code className="min-w-0 flex-1 truncate font-mono text-foreground text-xs">{command}</code>
        <CopyButton
          value={command}
          label={t("applyBar.copy")}
          variant="default"
          size="tiny"
          showToast={false}
          timeout={1400}
          className="shrink-0 whitespace-nowrap rounded-[max(2px,calc(var(--radius-md)-4px))]"
        />
      </div>
      <div className="studio-apply-extra flex shrink-0 items-center gap-1.5">
        <CopyButton
          value={shareUrl}
          label={t("applyBar.copyLink")}
          copiedLabel={t("applyBar.linkCopied")}
          iconType="link"
          variant="secondary"
          size="sm"
          showToast={false}
          timeout={1400}
          className="shrink-0 whitespace-nowrap"
        />
        <ButtonLink
          href={siteUrl}
          target="_blank"
          rel="noopener"
          variant="secondary"
          size="sm"
          className="shrink-0 whitespace-nowrap"
          suffix={<ArrowUpRight className="size-3.5" />}
        >
          {t("applyBar.seeSite")}
        </ButtonLink>
      </div>
    </div>
  );
}

function CanvasToolbar({
  activeSuite,
  onSuiteChange,
  viewport,
  onViewportChange,
  mode,
  onModeChange,
}: {
  activeSuite: PreviewSuite;
  onSuiteChange: (suite: PreviewSuite) => void;
  viewport: ViewportId;
  onViewportChange: (viewport: ViewportId) => void;
  mode: ThemeMode;
  onModeChange: (mode: ThemeMode) => void;
}) {
  const t = useTranslations("sailorStudio");
  const suiteLabel = (id: PreviewSuite) => t(`suites.${SUITE_LABEL_KEY[id]}`);
  const modeLabel = mode === "dark" ? t("mode.switchToLight") : t("mode.switchToDark");

  return (
    <div className="flex min-w-0 shrink-0 items-center gap-2 border-border/70 border-b px-3 py-2">
      {/* Wide canvas: every page as a tab. Narrow: one select — never a clipped row. */}
      <div className="studio-page-tabs min-w-0 flex-1">
        <Tabs
          value={activeSuite}
          size="sm"
          onValueChange={(value) => onSuiteChange(value as PreviewSuite)}
        >
          <TabsList aria-label={t("aria.previewPage")}>
            {SUITE_IDS.map((id) => (
              <TabsTrigger key={id} value={id} className="shrink-0 whitespace-nowrap">
                {suiteLabel(id)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <div className="studio-page-select min-w-0 flex-1">
        <Select value={activeSuite} onValueChange={(v) => onSuiteChange(v as PreviewSuite)}>
          <SelectTrigger size="small" className="h-8 w-40" aria-label={t("aria.previewPage")}>
            <SelectValue>{suiteLabel(activeSuite)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {SUITE_IDS.map((id) => (
              <SelectItem key={id} value={id}>
                {suiteLabel(id)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <ToggleGroup
        type="single"
        aria-label={t("aria.previewWidth")}
        value={viewport}
        onValueChange={(next) => next && onViewportChange(next as ViewportId)}
        className="studio-viewport shrink-0 rounded-[var(--radius-md)] border border-border bg-muted p-0.5"
      >
        {(Object.keys(VIEWPORT_SPEC) as ViewportId[]).map((id) => {
          const spec = VIEWPORT_SPEC[id];
          const label = t(`viewports.${spec.labelKey}`);
          return (
            <Tooltip key={id}>
              <TooltipTrigger asChild>
                <ToggleGroupItem
                  value={id}
                  aria-label={label}
                  className="h-7 shrink-0 whitespace-nowrap rounded-[max(2px,calc(var(--radius-md)-2px))] px-2 font-mono text-2xs tabular-nums"
                >
                  {spec.width}
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="tabular-nums">
                {label}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </ToggleGroup>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            shape="square"
            aria-label={modeLabel}
            onClick={() => onModeChange(mode === "dark" ? "light" : "dark")}
            className="size-8 shrink-0 p-0"
          >
            {mode === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">{modeLabel}</TooltipContent>
      </Tooltip>
    </div>
  );
}

function PreviewCanvas({
  preset,
  carrier,
  mode,
  onModeChange,
  activeSuite,
  onSuiteChange,
  viewport,
  onViewportChange,
  artboardRef,
  catalog,
}: {
  preset: Preset;
  carrier: PreviewCarrier;
  mode: ThemeMode;
  onModeChange: (mode: ThemeMode) => void;
  activeSuite: PreviewSuite;
  onSuiteChange: (suite: PreviewSuite) => void;
  viewport: ViewportId;
  onViewportChange: (viewport: ViewportId) => void;
  artboardRef: RefObject<HTMLDivElement | null>;
  catalog: CatalogView;
}) {
  const t = useTranslations("sailorStudio");
  const { width: viewportWidth } = VIEWPORT_SPEC[viewport];
  const isComponents = activeSuite === "components";
  const [catalogMounted, setCatalogMounted] = useState(isComponents);

  useEffect(() => {
    if (isComponents) setCatalogMounted(true);
  }, [isComponents]);

  const frameState = useMemo(
    () => ({
      preset,
      dark: mode === "dark",
      category: catalog.category,
      query: catalog.query,
      entry: catalog.entry,
    }),
    [preset, mode, catalog.category, catalog.query, catalog.entry],
  );

  // The carrier CSS is the production emitter scoped to this artboard: it sets
  // the same `--primary` / `--background` / `--font-sans` variables the app's
  // `html[data-brand]` swap sets, and mode is the canonical `.dark` class plus
  // `data-mode` isolation so light previews never inherit dark tokens from the host.
  return (
    <section
      aria-label={t("aria.preview")}
      className="theme-preview-canvas studio-canvas flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-muted/30"
    >
      <CanvasToolbar
        activeSuite={activeSuite}
        onSuiteChange={onSuiteChange}
        viewport={viewport}
        onViewportChange={onViewportChange}
        mode={mode}
        onModeChange={onModeChange}
      />

      {catalogMounted ? (
        <LazyCatalogPane
          visible={isComponents}
          state={frameState}
          width={viewportWidth}
          onCategoryChange={catalog.setCategory}
          onQueryChange={catalog.setQuery}
          onOpen={catalog.setEntry}
        />
      ) : null}

      <div
        aria-hidden={isComponents || undefined}
        className={cn("min-h-0 flex-1 overflow-auto p-3 sm:p-4", isComponents && "hidden")}
      >
        {carrier.warning ? (
          <p className="mx-auto mb-3 max-w-[80ch] rounded-[var(--radius-md)] border border-warning/40 bg-warning/10 px-3 py-2 text-warning-strong text-xs">
            {carrier.warning}
          </p>
        ) : null}
        {/* Viewport frame — centered; its width follows the chosen device. The
            pane scrolls when that artboard is taller than the remaining slot. */}
        <div
          ref={artboardRef}
          data-brand={carrier.brandId}
          data-mode={mode}
          style={{ maxWidth: `${viewportWidth}px`, minHeight: "100%" }}
          className={cn(
            "theme-preview-artboard mx-auto w-full overflow-hidden rounded-[var(--radius-lg)] border border-border/70 bg-background text-foreground transition-[max-width] duration-flow ease-out",
            mode === "dark" ? "dark" : "light",
            "text-sm [--studio-gap:1.125rem] [--studio-pad:1.25rem]",
          )}
        >
          {carrier.css ? <style>{carrier.css}</style> : null}
          <div className="theme-preview-grid gap-[var(--space-source-md,var(--studio-gap))] p-[var(--space-source-lg,var(--studio-pad))]">
            {activeSuite === "dashboard" ? (
              <>
                <DashboardPanel />
                <ChartsPanel />
              </>
            ) : null}
            {activeSuite === "pricing" ? <PricingPanel /> : null}
            {activeSuite === "forms" ? <FormsPanel /> : null}
            {activeSuite === "ai-chat" ? <AiChatPanel /> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function PreviewCard({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        // Uses the language's own --elevation-card (never host :root --shadow-md)
        // paired with the mode-isolated --edge-soft hairline so each of the 9
        // design languages renders its authentic elevation in both light and dark.
        "rounded-[var(--radius-card,var(--radius-lg))] bg-card p-[var(--space-source-lg,var(--studio-pad))] text-card-foreground",
        "shadow-[0_0_0_1px_var(--edge-soft),var(--elevation-card)]",
        className,
      )}
    >
      <div className="mb-4">
        <h3 className="text-sm" style={{ fontWeight: "var(--font-weight-heading, 600)" }}>
          {title}
        </h3>
      </div>
      {children}
    </section>
  );
}

function FormInput({
  label,
  value,
  type = "text",
}: {
  label: string;
  value: string;
  type?: string;
}) {
  // The library field, not a hand-rolled <input>: it owns the focus ring,
  // invalid state, affix layout and read-only treatment. Its geometry is a
  // CSS-variable contract (getInputStyle merges the caller's style last), so
  // the preview points it at the carrier's control ladder instead of the
  // primitive's factory px — the field still changes with the design language.
  return (
    <Input
      readOnly
      id={`preview-${label.toLowerCase().replace(/\s+/g, "-")}`}
      label={label}
      type={type}
      value={value}
      style={
        {
          "--input-height": "var(--control-height-md, 2.5rem)",
          "--input-radius": "var(--radius-inputs, var(--radius-md))",
          "--input-font-size": "var(--control-font-size-md, 0.875rem)",
        } as CSSProperties
      }
    />
  );
}

const FormsPanel = memo(function FormsPanel() {
  return (
    <PreviewCard title="Create an account" className="mx-auto max-w-md">
      <p className="mb-5 text-muted-foreground text-xs">Start building in seconds.</p>
      <div className="grid gap-4">
        <FormInput label="Full name" value="Ava Johnson" />
        <FormInput label="Email" value="ava.johnson@example.com" />
        <FormInput label="Password" value="************" type="password" />
        <Checkbox defaultChecked className="text-muted-foreground text-xs">
          I agree to the Terms of Service and Privacy Policy
        </Checkbox>
        <Button type="button">Create account</Button>
      </div>
    </PreviewCard>
  );
});

const PricingPanel = memo(function PricingPanel() {
  const plans = [
    {
      name: "Starter",
      price: "$0",
      items: ["Up to 3 projects", "Basic templates", "Community support"],
    },
    {
      name: "Pro",
      price: "$19",
      items: ["Unlimited projects", "Priority support", "Custom branding"],
      popular: true,
    },
    { name: "Team", price: "$49", items: ["Team collaboration", "Admin dashboard", "API access"] },
  ];

  return (
    <PreviewCard title="Choose your plan">
      <div className="theme-pricing-grid gap-4">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={cn(
              "flex h-full min-w-0 flex-col rounded-[max(4px,calc(var(--radius-card,var(--radius-lg))-4px))] p-4 shadow-[0_0_0_1px_var(--edge-soft)]",
              plan.popular &&
                "shadow-[0_0_0_1px_var(--edge-medium),var(--elevation-raised,var(--elevation-card))]",
            )}
          >
            <div className="mb-2 flex min-h-5 items-center">
              {plan.popular ? <Badge size="sm">Most popular</Badge> : null}
            </div>
            <div className="font-semibold text-sm">{plan.name}</div>
            <div className="mt-3 flex items-end gap-1">
              <span className="font-bold text-2xl tabular-nums">{plan.price}</span>
              <span className="text-muted-foreground text-xs">/month</span>
            </div>
            <ul className="mt-4 flex-1 space-y-2 text-xs">
              {plan.items.map((item) => (
                <li key={item} className="flex items-start gap-2 text-muted-foreground">
                  <Check className="mt-0.5 size-3 shrink-0 text-primary" />
                  <span className="min-w-0 leading-5">{item}</span>
                </li>
              ))}
            </ul>
            <Button
              className="mt-auto w-full"
              size="sm"
              type="button"
              variant={plan.popular ? "default" : "outline"}
            >
              {plan.popular ? "Choose Pro" : "Get started"}
            </Button>
          </div>
        ))}
      </div>
    </PreviewCard>
  );
});

const DASHBOARD_STATS = [
  ["Total Projects", "24", "12%"],
  ["Active Users", "1,248", "8%"],
  ["API Requests", "98.4K", "15%"],
  ["Revenue", "$12.6K", "18%"],
] as const;

const DASHBOARD_PROJECTS = [
  { name: "Nebutra Marketing", ref: "nebutra/marketing · v2.4.1", paused: false, age: "1d ago" },
  { name: "Design System v2", ref: "nebutra/tokens · v5.0.0", paused: false, age: "2d ago" },
  { name: "AI Assistant", ref: "nebutra/agent · v1.8.3", paused: false, age: "3d ago" },
  { name: "Analytics Pipeline", ref: "nebutra/metrics · v0.9.4", paused: true, age: "4d ago" },
] as const;

const DashboardPanel = memo(function DashboardPanel() {
  return (
    <PreviewCard title="Project Overview">
      {/* Stat tiles: no own bg — blend into parent card. Spacing + typography hierarchy alone. */}
      <div className="theme-stats-grid gap-x-6 gap-y-3">
        {DASHBOARD_STATS.map(([label, value, delta]) => (
          <div key={label} className="p-1">
            <div className="text-muted-foreground text-[11px]">{label}</div>
            <div className="mt-1 font-bold text-lg tabular-nums">{value}</div>
            <div className="mt-1 text-[11px] text-success-strong tabular-nums">
              +{delta} vs last 7 days
            </div>
          </div>
        ))}
      </div>
      {/* Project list: faint dividers + mono deployment refs so Code face updates are immediately visible. */}
      <div className="mt-4 divide-y divide-[var(--edge-faint)]">
        {DASHBOARD_PROJECTS.map((project) => (
          <div
            key={project.name}
            className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2.5"
          >
            <div className="min-w-0">
              <div className="truncate font-medium text-xs">{project.name}</div>
              <code className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground tabular-nums">
                {project.ref}
              </code>
            </div>
            <Badge
              variant={project.paused ? "purple-subtle" : "green-subtle"}
              size="sm"
              className="shrink-0 whitespace-nowrap"
            >
              {project.paused ? "Paused" : "Active"}
            </Badge>
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
              {project.age}
            </span>
          </div>
        ))}
      </div>
    </PreviewCard>
  );
});

const AiChatPanel = memo(function AiChatPanel() {
  return (
    <PreviewCard title="AI Assistant" className="mx-auto max-w-lg">
      <div className="mb-4 flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-full bg-[color-mix(in_oklch,hsl(var(--primary)),transparent_85%)] text-primary">
          <Sparkles className="size-4" />
        </span>
        <div>
          <div className="font-medium text-xs">Nebutra Agent</div>
          <div className="text-[11px] text-success-strong">Online</div>
        </div>
      </div>
      <div className="ml-auto max-w-[72%] rounded-[var(--radius-lg)] bg-primary p-3 text-primary-foreground text-xs">
        Can you help me analyze last month's growth?
      </div>
      {/* Assistant message bubble: foreground-mix at 4% — barely visible halo
          that hints "this is a bubble" without forming a hard rectangle. */}
      <div className="mt-3 max-w-[78%] rounded-[var(--radius-lg)] bg-[var(--edge-faint)] p-3 text-xs">
        Sure. Growth improved across activation and retention. I attached the report.
        <div className="mt-3 flex items-center justify-between gap-2 rounded-[max(4px,calc(var(--radius-lg)-6px))] bg-[var(--edge-soft)] p-2">
          <code className="min-w-0 truncate font-mono text-xs tabular-nums">growth-report.pdf</code>
          <Clipboard className="size-3 shrink-0 text-muted-foreground" />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {["Retention", "Region", "Revenue"].map((item) => (
          <Button key={item} shape="pill" size="tiny" type="button" variant="secondary">
            {item}
          </Button>
        ))}
      </div>
    </PreviewCard>
  );
});

const ChartsPanel = memo(function ChartsPanel() {
  return (
    <PreviewCard title="Charts">
      <div className="theme-charts-grid gap-3">
        <MiniChart title="User Growth" value="1,248" variant="line" />
        <MiniChart title="Revenue" value="$12,426" variant="bar" />
        <MiniChart title="API Requests" value="98,426" variant="area" />
      </div>
    </PreviewCard>
  );
});

function MiniChart({
  title,
  value,
  variant,
}: {
  title: string;
  value: string;
  variant: "line" | "bar" | "area";
}) {
  const t = useTranslations("sailorStudio");
  const bars = [42, 58, 46, 72, 64, 55];
  // Flat mini chart — no nested card frame, no inner well bg. Numbers +
  // sparkline sit directly on the parent Charts card.
  return (
    <div className="min-w-0 p-1">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-medium text-xs leading-4">{title}</div>
          <div className="mt-1 font-bold text-lg tabular-nums">{value}</div>
        </div>
        <Badge variant="green-subtle" size="sm" className="shrink-0 whitespace-nowrap tabular-nums">
          +12.5%
        </Badge>
      </div>
      <div className="relative h-28 overflow-hidden p-1">
        {variant === "bar" ? (
          <div className="flex h-full items-end gap-3">
            {bars.map((height) => (
              <span
                key={`${title}-${height}`}
                className="flex-1 rounded-t-[var(--radius-sm)] bg-[color-mix(in_oklch,hsl(var(--primary)),transparent_20%)]"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        ) : (
          <>
            <div className="absolute inset-x-3 bottom-3 h-[38%] rounded-t-full bg-[color-mix(in_oklch,hsl(var(--primary)),transparent_85%)] blur-sm" />
            <svg
              className="absolute inset-3 size-[calc(100%-1.5rem)]"
              viewBox="0 0 320 120"
              role="img"
              aria-label={t("aria.trend", { title })}
            >
              {/* SVG paint goes through `style`, not presentation attributes:
                  var() is not substituted inside an attribute value. */}
              <path
                d="M0 88 C42 74 56 48 98 54 C146 60 156 28 204 38 C250 47 258 20 320 24"
                style={{ stroke: "hsl(var(--primary))" }}
                strokeLinecap="round"
                strokeWidth="5"
                fill="none"
              />
              {variant === "area" && (
                <path
                  d="M0 88 C42 74 56 48 98 54 C146 60 156 28 204 38 C250 47 258 20 320 24 L320 120 L0 120 Z"
                  style={{ fill: "color-mix(in oklch, hsl(var(--primary)), transparent 78%)" }}
                />
              )}
            </svg>
          </>
        )}
      </div>
    </div>
  );
}

/** Whether the URL marks the look as an agent's proposal (`?proposed=1`, set by `nebutra studio preview`). */
function isProposal(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.has("proposed") || params.has("from");
}

/**
 * The agent loop's review step: a look an agent proposed, shown as such. The
 * person approves by handing the pull command back — unchanged, or with what
 * they adjusted here, since the command always carries the current look.
 */
function ProposalBanner({
  proposed,
  preset,
  onDismiss,
}: {
  proposed: string;
  preset: Preset;
  onDismiss: () => void;
}) {
  const t = useTranslations("sailorStudio");
  const changed = presetArgument(preset) !== proposed;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-border/70 border-b bg-muted/40 px-4 py-2.5 text-xs"
    >
      <span className="min-w-0 flex-1 text-muted-foreground">
        <span className="font-medium text-foreground">{t("proposal.agent")}</span>{" "}
        {t("proposal.intro")} {changed ? t("proposal.changed") : t("proposal.unchanged")}
      </span>
      <CopyButton
        value={pullCommand(preset)}
        label={changed ? t("proposal.copyUpdated") : t("proposal.approveCopy")}
        copiedLabel={t("proposal.copied")}
        variant="ink"
        size="tiny"
        showToast={false}
        timeout={2500}
        className="shrink-0 whitespace-nowrap"
      />
      <Button
        type="button"
        variant="ghost"
        size="tiny"
        onClick={onDismiss}
        className="shrink-0 whitespace-nowrap"
      >
        {t("proposal.dismiss")}
      </Button>
    </div>
  );
}

/** The preset in the page's URL (`?preset=`), so a look is a link. */
function presetFromLocation(): Preset | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("preset");
  if (!raw) return null;
  try {
    return parsePreset(raw);
  } catch {
    return null;
  }
}

export function StudioWorkbench() {
  const t = useTranslations("sailorStudio");
  const [preset, setPreset] = useState<Preset>({ base: "factory" });
  const [mode, setMode] = useState<ThemeMode>(() => defaultModeForBase("factory"));
  const [step, setStep] = useState<Step>("look");
  // Phone: the controls are a sheet under the preview; it can fold down to its tabs.
  const [sheetOpen, setSheetOpen] = useState(true);
  const [activeSuite, setActiveSuite] = useState<PreviewSuite>("dashboard");
  const [catalogCategory, setCatalogCategory] = useState<CatalogFilter>("all");
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogEntry, setCatalogEntry] = useState<string | null>(null);
  const openEntry = useCallback((entry: string | null) => setCatalogEntry(entry), []);
  const catalog: CatalogView = useMemo(
    () => ({
      category: catalogCategory,
      query: catalogQuery,
      entry: catalogEntry,
      setCategory: (category) => {
        setCatalogCategory(category);
        setCatalogEntry(null);
      },
      setQuery: (query) => {
        setCatalogQuery(query);
        setCatalogEntry(null);
      },
      setEntry: openEntry,
    }),
    [catalogCategory, catalogQuery, catalogEntry, openEntry],
  );
  const [viewport, setViewport] = useState<ViewportId>("1280x800");
  const [baseHref, setBaseHref] = useState<string>("");

  // Read the preset from the URL after mount (the server render has no query),
  // then keep the URL following it — but only once it has been read: writing
  // first would drop the `?preset=` the page was opened with.
  const [ready, setReady] = useState(false);
  const [proposal, setProposal] = useState<{ code: string } | null>(null);
  useEffect(() => {
    setBaseHref(window.location.href);
    const initial = presetFromLocation();
    if (initial && isProposal()) setProposal({ code: presetArgument(initial) });
    if (initial) {
      setPreset(initial);
      // A shared look opens where it can be adjusted, not back at the start.
      setStep("adjust");
      // Open the preview in the look's explicit mode, else its language's darkDefault.
      setMode(resolveModeForPreset(initial));
    }
    setReady(true);
  }, []);

  // Always compute a clean share URL without internal review params (`?proposed=1`, `?from=...`).
  const shareUrl = useMemo(
    () => (baseHref ? buildShareUrl(baseHref, preset) : ""),
    [baseHref, preset],
  );

  // Debounce history.replaceState + document.cookie writes so dragging the
  // ColorPicker never triggers Safari's 100 calls / 30s SecurityError or
  // per-frame cookie IPC while CSS variable updates stay instantaneous.
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      const url = new URL(window.location.href);
      const plainFactory = preset.base === "factory" && Object.keys(preset).length === 1;
      if (plainFactory) url.searchParams.delete("preset");
      else url.searchParams.set("preset", presetArgument(preset));
      const nextHref = url.toString();
      if (nextHref !== window.location.href) {
        try {
          window.history.replaceState(null, "", url);
        } catch {
          // Safari rate-limits history.replaceState under extreme rapid updates.
        }
      }
      // The template site follows Studio: it reads this look from the shared cookie.
      writePresetCookie(plainFactory ? null : presetArgument(preset));
    }, PERSIST_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [preset, ready]);

  const carrier = useMemo<PreviewCarrier>(() => paintedCarrierForPreset(preset), [preset]);

  const artboardRef = useRef<HTMLDivElement>(null);
  const [tokenRows, setTokenRows] = useState<TokenRow[]>([]);
  // Only flush computed styles when Step 3 (Apply) is actually visible, avoiding
  // synchronous getComputedStyle layout flushes during pointermove in Adjust.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the deps are the re-read trigger — the artboard itself is read through a ref, not captured here.
  useEffect(() => {
    if (step !== "apply") return;
    const frame = requestAnimationFrame(() => {
      const el = artboardRef.current;
      if (!el) return;
      const computed = getComputedStyle(el);
      setTokenRows(
        INSPECTED_VARS.map((name) => ({
          name,
          value: computed.getPropertyValue(name).trim(),
        })).filter((row) => row.value.length > 0),
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [step, mode, carrier.css, activeSuite]);

  // The panel is one scroll region; a new step starts at its top.
  const panelBodyRef = useRef<HTMLDivElement>(null);
  const goTo = useCallback((next: Step) => {
    setStep(next);
    setSheetOpen(true);
    panelBodyRef.current?.scrollTo({ top: 0 });
  }, []);

  const handleSelectBase = useCallback(
    (nextBase: PresetBase) => {
      if (nextBase === preset.base) return;
      setPreset({ base: nextBase });
      setMode(defaultModeForBase(nextBase));
    },
    [preset.base],
  );

  const handleKnobsChange = useCallback(
    (next: Preset) => {
      setPreset(next);
      if (next.mode !== preset.mode) {
        setMode(resolveModeForPreset(next));
      }
    },
    [preset.mode],
  );

  const handleResetAll = useCallback(() => {
    setPreset({ base: preset.base });
    setMode(defaultModeForBase(preset.base));
  }, [preset.base]);

  const handleOpenSavedPreset = useCallback(
    (next: Preset) => {
      setPreset(next);
      setMode(resolveModeForPreset(next));
      goTo("adjust");
    },
    [goTo],
  );

  const handleDismissProposal = useCallback(() => {
    setProposal(null);
    if (typeof window === "undefined") return;
    const clean = buildShareUrl(window.location.href, preset);
    if (clean !== window.location.href) {
      try {
        window.history.replaceState(null, "", clean);
      } catch {
        // Ignore Safari replaceState rate limits.
      }
    }
  }, [preset]);

  const siteUrl = `${ACME_SITE}/?preset=${encodeURIComponent(presetArgument(preset))}`;
  const nextStepId = STEP_IDS[STEP_IDS.indexOf(step) + 1];

  return (
    <div className="studio-frame flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background text-foreground">
      <ThumbStyles />
      {proposal ? (
        <ProposalBanner
          proposed={proposal.code}
          preset={preset}
          onDismiss={handleDismissProposal}
        />
      ) : null}
      <div className="studio-layout min-h-0 flex-1 overflow-hidden">
        <aside
          aria-label={t("aria.controls")}
          data-sheet={sheetOpen ? "open" : "closed"}
          className="studio-panel flex min-h-0 flex-col bg-card"
        >
          <div className="border-border/70 border-b px-4 pt-3 pb-3">
            <div className="mb-3 flex min-w-0 items-center justify-between gap-3">
              <h1 className="min-w-0 truncate text-foreground text-sm">{t("title")}</h1>
              <Button
                type="button"
                variant="ghost"
                size="tiny"
                className="studio-sheet-toggle -mr-2 shrink-0 whitespace-nowrap text-muted-foreground"
                aria-expanded={sheetOpen}
                onClick={() => setSheetOpen((open) => !open)}
                suffix={sheetOpen ? <ChevronDown /> : <ChevronUp />}
              >
                {sheetOpen ? t("controls.hide") : t("controls.show")}
              </Button>
            </div>
            <Tabs value={step} size="sm" onValueChange={(value) => goTo(value as Step)}>
              <TabsList aria-label={t("aria.steps")} className="grid w-full grid-cols-3">
                {STEP_IDS.map((id, i) => (
                  <TabsTrigger key={id} value={id} className="whitespace-nowrap">
                    <span className="mr-1 text-muted-foreground tabular-nums">{i + 1}</span>
                    {t(`steps.${id}.label`)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          {/* The one scroll region of the panel. */}
          <div
            ref={panelBodyRef}
            className="studio-panel-body min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-6"
          >
            <div className="mb-4">
              <h2 className="text-foreground text-base">{t(`steps.${step}.title`)}</h2>
              <p className="mt-1 text-muted-foreground text-xs">{t(`steps.${step}.hint`)}</p>
            </div>
            {step === "look" || step === "adjust" ? (
              <div className="mb-4">
                <YourPresets preset={preset} onOpen={handleOpenSavedPreset} />
              </div>
            ) : null}
            {step === "look" ? (
              <LookStep base={preset.base} mode={mode} onSelect={handleSelectBase} />
            ) : null}
            {step === "adjust" ? (
              <StudioKnobs
                preset={preset}
                onChange={handleKnobsChange}
                onResetAll={handleResetAll}
              />
            ) : null}
            {step === "apply" ? (
              <StudioOutput
                preset={preset}
                rows={tokenRows}
                shareUrl={shareUrl}
                siteUrl={siteUrl}
              />
            ) : null}
            {nextStepId ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-6 w-full whitespace-nowrap"
                onClick={() => goTo(nextStepId)}
                suffix={<ArrowRight className="size-3.5" />}
              >
                {t("controls.nextStep", { step: t(`steps.${nextStepId}.label`).toLowerCase() })}
              </Button>
            ) : null}
            {/* The cookie question lands here — after the step, never on the canvas
                and never ahead of the work (cookie-consent-banner.tsx). */}
            <div
              id={CONSENT_SLOT_ID}
              data-ready={ready ? "" : undefined}
              className="mt-6 empty:hidden"
            />
          </div>
        </aside>
        <PreviewCanvas
          preset={preset}
          carrier={carrier}
          mode={mode}
          onModeChange={setMode}
          activeSuite={activeSuite}
          onSuiteChange={setActiveSuite}
          viewport={viewport}
          onViewportChange={setViewport}
          artboardRef={artboardRef}
          catalog={catalog}
        />
      </div>
      <ApplyBar preset={preset} shareUrl={shareUrl} siteUrl={siteUrl} />
    </div>
  );
}
