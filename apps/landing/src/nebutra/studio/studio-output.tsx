"use client";

import type {
  ExportModeChoice,
  TokenExportFormatId,
  TokenModel,
} from "@nebutra/design-sync/serialize/formats";
import { ArrowUpRight, ChevronDown, Download } from "@nebutra/icons";
import { getBuiltInBrandPackage, getLanguageById } from "@nebutra/theme/client";
import { type BrandPackage, emitBrandCss } from "@nebutra/tokens/brand-package";
import {
  encodePreset,
  factoryBrandPackage,
  PRESET_SCHEMA_ID,
  type Preset,
  resolvePreset,
} from "@nebutra/tokens/preset";
import { TOKEN_VALUES } from "@nebutra/tokens/values";
import {
  Badge,
  Button,
  ButtonLink,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  CopyButton,
  ToggleGroup,
  ToggleGroupItem,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { contrastLevel, contrastRatio } from "./contrast";
import { channelsToCss, type TokenRow } from "./theme-token-data";

/**
 * What Studio hands over: the preset as a code, and the two commands that put
 * it on a project. A plain language is its own id (`linear`); anything tuned
 * is a code. Both commands take either.
 */
export function presetArgument(preset: Preset): string {
  return Object.keys(preset).length === 1 ? preset.base : encodePreset(preset);
}

/** Existing project — the command the apply bar always shows. */
export const applyCommand = (preset: Preset) => `nebutra apply --preset ${presetArgument(preset)}`;

/** Existing project, as an agent runs it (same apply path, reads JSON / links too). */
export const pullCommand = (preset: Preset) => `nebutra studio pull ${presetArgument(preset)}`;

/**
 * What a person pastes to their coding agent: the look, how to apply it, and
 * how to propose the next one — so the loop continues in the agent, not here.
 */
export const agentPrompt = (preset: Preset) =>
  [
    `Use this Sailor Studio look: ${presetArgument(preset)}.`,
    `In this Sailor project run \`${pullCommand(preset)}\` (new project: \`${createCommand(preset)}\`).`,
    `To change it, write a preset against ${PRESET_SCHEMA_ID}, run \`nebutra studio preview '<json>'\`, and send me the link to review before pulling.`,
  ].join("\n");

/** New project. */
export const createCommand = (preset: Preset) =>
  `npx create-sailor@latest my-app --preset ${presetArgument(preset)}`;

// ─── token export ────────────────────────────────────────────────────────────

const isPlain = (preset: Preset) => Object.keys(preset).length === 1;

/** File stem: the language id for a plain language, `<base>-preset` once anything is tuned. */
export function presetExportStem(preset: Preset): string {
  return isPlain(preset) ? preset.base : `${preset.base}-preset`;
}

/**
 * The Brand Package a preset paints with, or null for plain factory, which is
 * the token source itself. A plain language is its shipped package, as in
 * `skins/<id>.css`; a tuned one is resolved over it, as the artboard and
 * `nebutra apply --preset` do.
 */
function presetBrand(preset: Preset): BrandPackage | null {
  if (preset.base === "factory" && isPlain(preset)) return null;
  const base =
    preset.base === "factory" ? factoryBrandPackage() : getBuiltInBrandPackage(preset.base);
  if (!base) return null;
  if (isPlain(preset)) return base;
  return resolvePreset(preset, base, { id: presetExportStem(preset), name: base.name }).brand;
}

/**
 * The preset's token model, built from the same layers as the design site's
 * token export (apps/design /tokens/export): the DTCG source, the variables
 * styles.css adds, recipe.css when the caller has it, then the preset's Brand
 * Package. The serializers and the DTCG files load on first use.
 */
export async function presetTokenModel(
  preset: Preset,
  options: { recipeCss?: string | undefined } = {},
): Promise<TokenModel> {
  const [sync, core, semantic, light, dark, names, borders, springs] = await Promise.all([
    import("@nebutra/design-sync/serialize/formats"),
    import("@nebutra/design-tokens/tokens/core.json"),
    import("@nebutra/design-tokens/tokens/semantic.json"),
    import("@nebutra/design-tokens/tokens/themes/light.json"),
    import("@nebutra/design-tokens/tokens/themes/dark.json"),
    import("@nebutra/design-tokens/scripts/css-var-name.mjs"),
    import("@nebutra/design-tokens/scripts/derive-border-tier.mjs"),
    import("@nebutra/design-tokens/scripts/spring.mjs"),
  ]);
  const brand = presetBrand(preset);
  // The registry's name and first mode, as the design site's files carry them.
  // A preset that picks a mode has it on the resolved brand (when the base can
  // show it). The factory package itself says light; the registry says dark.
  const language = getLanguageById(preset.base);
  const name = language?.name ?? preset.base;
  const picksMode = preset.mode === "light" || preset.mode === "dark";
  const opensDark = picksMode ? brand?.darkDefault : language?.darkDefault;
  return sync.buildTokenModel({
    language: { id: presetExportStem(preset), name: isPlain(preset) ? name : `${name} preset` },
    defaultMode: opensDark ? "dark" : "light",
    sources: {
      core: core.default,
      semantic: semantic.default,
      light: light.default,
      dark: dark.default,
    },
    cssVarName: names.pathToCssVarName,
    derive: [borders.deriveBorderTier, springs.deriveSpring],
    layers: [
      sync.valuesLayer("styles", TOKEN_VALUES, { fillOnly: true }),
      ...(options.recipeCss ? [sync.cssLayer("recipe", options.recipeCss)] : []),
      ...(brand ? [sync.cssLayer("language", emitBrandCss(brand, { mode: "global" }))] : []),
    ],
  });
}

export interface PresetExportFile {
  name: string;
  text: string;
  mime: string;
}

/** One export file for a built model, named as the design site names its files. */
export async function presetExportFile(
  model: TokenModel,
  format: TokenExportFormatId,
  mode: ExportModeChoice,
): Promise<PresetExportFile> {
  const sync = await import("@nebutra/design-sync/serialize/formats");
  return {
    name: sync.exportFileName(model.language.id, format, mode),
    text: sync.serializeTokens(model, format, mode),
    mime: sync.tokenExportFormat(format).mime,
  };
}

const copyProps = {
  variant: "tertiary",
  size: "tiny",
  showToast: false,
  timeout: 1200,
  className: "h-7 shrink-0 border-border/70 bg-card/70 px-2 text-2xs",
} as const;

const EXPORT_FORMATS: { id: TokenExportFormatId; label: string }[] = [
  { id: "dtcg", label: "DTCG" },
  { id: "figma", label: "Figma" },
  { id: "tailwind", label: "Tailwind" },
  { id: "css", label: "CSS" },
];

const EXPORT_MODES: { id: ExportModeChoice; label: string }[] = [
  { id: "both", label: "Both modes" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

const toggleItem = "h-7 px-2 text-2xs";

function TokenExport({ preset, recipeCss }: { preset: Preset; recipeCss?: string | undefined }) {
  const [format, setFormat] = useState<TokenExportFormatId>("dtcg");
  const [mode, setMode] = useState<ExportModeChoice>("both");
  const [model, setModel] = useState<{ key: string; model: TokenModel } | null>(null);
  const [file, setFile] = useState<PresetExportFile | null>(null);
  const [failed, setFailed] = useState(false);
  // Rebuild when the look changes, not when the parent hands over a new object for the same one.
  const key = presetArgument(preset);
  const latest = useRef(preset);
  latest.current = preset;

  useEffect(() => {
    let live = true;
    setFailed(false);
    presetTokenModel(latest.current, { recipeCss })
      .then((built) => {
        if (live) setModel({ key, model: built });
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [recipeCss, key]);

  const current = model?.key === key ? model.model : null;
  useEffect(() => {
    if (!current) return;
    let live = true;
    presetExportFile(current, format, mode)
      .then((next) => {
        if (live) setFile(next);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [current, format, mode]);

  const ready =
    file !== null && current !== null && file.name.startsWith(`${current.language.id}.`);
  const lines = useMemo(() => (file ? file.text.split("\n").length - 1 : 0), [file]);

  const download = () => {
    if (!file) return;
    const url = URL.createObjectURL(new Blob([file.text], { type: file.mime }));
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    // Give the browser a tick to start the download before the URL goes.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <div className="grid gap-2 pt-2">
      <ToggleGroup
        aria-label="Format"
        className="flex-wrap justify-start"
        onValueChange={(next) => {
          if (typeof next === "string" && next) setFormat(next as TokenExportFormatId);
        }}
        size="sm"
        type="single"
        value={format}
      >
        {EXPORT_FORMATS.map((entry) => (
          <ToggleGroupItem className={toggleItem} key={entry.id} value={entry.id}>
            {entry.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <ToggleGroup
        aria-label="Mode"
        className="flex-wrap justify-start"
        onValueChange={(next) => {
          if (typeof next === "string" && next) setMode(next as ExportModeChoice);
        }}
        size="sm"
        type="single"
        value={mode}
      >
        {EXPORT_MODES.map((entry) => (
          <ToggleGroupItem className={toggleItem} key={entry.id} value={entry.id}>
            {entry.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex min-w-0 items-center gap-2">
        <p
          aria-live="polite"
          className="min-w-0 flex-1 truncate font-mono text-2xs text-muted-foreground"
        >
          {failed ? (
            "The tokens could not be built."
          ) : ready && file ? (
            <>
              <bdi className="text-foreground">{file.name}</bdi>{" "}
              <bdi>{lines.toLocaleString("en")} lines</bdi>
            </>
          ) : (
            "Building…"
          )}
        </p>
        <Button
          disabled={!ready}
          onClick={download}
          size="sm"
          variant="tertiary"
          className="h-7 shrink-0 px-2 text-2xs"
        >
          <Download aria-hidden className="size-3.5" />
          Download
        </Button>
        {ready && file ? (
          <CopyButton {...copyProps} label="Copy" value={file.text} />
        ) : (
          <Button className={copyProps.className} disabled size="tiny" variant="tertiary">
            Copy
          </Button>
        )}
      </div>
      {recipeCss ? null : (
        <p className="text-2xs text-muted-foreground">
          Leaves out the component recipe defaults (button, control and focus ring tokens from
          recipe.css). A Sailor project already has them.
        </p>
      )}
    </div>
  );
}

function Block({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid min-w-0 gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-foreground text-xs">{title}</h3>
          {hint ? <p className="text-2xs text-muted-foreground">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Command({ command }: { command: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-[var(--radius-md)] border border-border bg-background py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-2xs text-foreground">
        {command}
      </code>
      <CopyButton {...copyProps} value={command} label="Copy" />
    </div>
  );
}

function ContrastRow({ label, fg, bg }: { label: string; fg?: string; bg?: string }) {
  const ratio = fg && bg ? contrastRatio(fg, bg) : null;
  if (ratio === null) return null;
  const level = contrastLevel(ratio);
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-foreground tabular-nums">{ratio.toFixed(2)}:1</span>
        <Badge variant={level === "Fail" ? "red-subtle" : "green-subtle"} size="sm">
          {level}
        </Badge>
      </span>
    </div>
  );
}

export function StudioOutput({
  preset,
  rows,
  shareUrl,
  siteUrl,
  recipeCss,
}: {
  preset: Preset;
  /** The variables the artboard actually resolves (read off its computed style). */
  rows: TokenRow[];
  shareUrl: string;
  /** The template site, wearing this look. */
  siteUrl: string;
  /**
   * recipe.css as shipped, read on the server. With it the token export carries
   * the component recipe defaults too, as the design site's files do.
   */
  recipeCss?: string | undefined;
}) {
  const argument = presetArgument(preset);
  const value = (name: string) => rows.find((row) => row.name === name)?.value;
  const [tokensOpen, setTokensOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="grid min-w-0 gap-5">
      <Block
        title="Your preset"
        hint="The whole look, as one code"
        action={<CopyButton {...copyProps} value={argument} label="Copy" />}
      >
        <div className="truncate rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 font-mono text-foreground text-lg tracking-wide">
          {argument}
        </div>
      </Block>

      <Block
        title="Hand to your agent"
        hint="Paste into Claude Code, Codex or Cursor — it applies this look and can propose the next"
        action={<CopyButton {...copyProps} value={agentPrompt(preset)} label="Copy" />}
      >
        <pre className="whitespace-pre-wrap rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 font-mono text-2xs text-muted-foreground leading-relaxed">
          {agentPrompt(preset)}
        </pre>
      </Block>

      <Block title="Existing project" hint="Run it at the project root">
        <Command command={applyCommand(preset)} />
      </Block>

      <Block title="New project">
        <Command command={createCommand(preset)} />
      </Block>

      <Block
        title="Share"
        hint="Opens Studio on this look"
        action={
          <CopyButton
            {...copyProps}
            value={shareUrl}
            label="Copy link"
            copiedLabel="Link copied"
            iconType="link"
          />
        }
      >
        <p className="truncate font-mono text-2xs text-muted-foreground">{shareUrl}</p>
      </Block>

      <ButtonLink
        href={siteUrl}
        target="_blank"
        rel="noopener"
        variant="secondary"
        size="sm"
        className="w-full"
        suffix={<ArrowUpRight className="size-3.5" />}
      >
        See it as a site
      </ButtonLink>

      <Block title="Contrast" hint="WCAG ratio for the three pairs that carry text">
        <div className="grid gap-1.5">
          <ContrastRow
            label="Text on canvas"
            fg={value("--foreground")}
            bg={value("--background")}
          />
          <ContrastRow
            label="Muted text"
            fg={value("--muted-foreground")}
            bg={value("--background")}
          />
          <ContrastRow
            label="Button label"
            fg={value("--primary-foreground")}
            bg={value("--primary")}
          />
        </div>
      </Block>

      <Collapsible
        open={exportOpen}
        onOpenChange={setExportOpen}
        className="border-border/70 border-t pt-3"
      >
        <CollapsibleTrigger className="flex h-8 w-full items-center justify-between rounded-[var(--radius-md)] text-start font-medium text-muted-foreground text-xs hover:text-foreground">
          <span>Export tokens — DTCG, Figma, Tailwind, CSS</span>
          <ChevronDown
            className={cn("size-4 transition-transform duration-flow", exportOpen && "rotate-180")}
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <TokenExport preset={preset} recipeCss={recipeCss} />
        </CollapsibleContent>
      </Collapsible>

      <Collapsible
        open={tokensOpen}
        onOpenChange={setTokensOpen}
        className="border-border/70 border-t pt-3"
      >
        <CollapsibleTrigger className="flex h-8 w-full items-center justify-between rounded-[var(--radius-md)] text-left font-medium text-muted-foreground text-xs hover:text-foreground">
          <span>Tokens — the values the preview resolves</span>
          <ChevronDown
            className={cn("size-4 transition-transform duration-flow", tokensOpen && "rotate-180")}
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="grid gap-1.5 pt-2">
            {rows.map((row) => (
              <div
                key={row.name}
                className="grid grid-cols-[1rem_minmax(0,1fr)] items-center gap-2 text-xs"
              >
                <span
                  className="size-4 rounded-[var(--radius-sm)] border border-border"
                  style={{ background: channelsToCss(row.value, "transparent") }}
                />
                <div className="flex min-w-0 justify-between gap-2">
                  <span className="truncate font-mono text-foreground">{row.name}</span>
                  <span className="truncate font-mono text-2xs text-muted-foreground">
                    {row.value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
