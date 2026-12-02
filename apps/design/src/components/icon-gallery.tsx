"use client";

import * as AllIcons from "@nebutra/icons";
import { Check, Copy, MagnifyingGlass as Search } from "@nebutra/icons";
import { Button, Input, Slider, ToggleGroup, ToggleGroupItem } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { useCopy } from "@/lib/use-copy";
import {
  CATEGORIES,
  type CategoryId,
  categoryOf,
  type IconStyle,
  importSnippet,
  jsxSnippet,
  searchIcons,
  TONES,
  type ToneId,
  tidySvg,
} from "../app/(foundations)/icons/_lib/icon-catalog";

/**
 * IconBox — studio-grade @nebutra/icons workbench.
 *
 * Compact 2-row control bar above the fold (Row 1: search + count + copy format +
 * size + stroke weight + semantic tone; Row 2: localized category pills), followed
 * by a 1px hairline glyph grid and sticky code inspector.
 */

type IconComponent = React.ComponentType<{
  size?: number | string;
  className?: string;
  stroke?: string;
  strokeWidth?: number;
  overflow?: string;
}>;

const ICONS = new Map<string, IconComponent>(
  Object.entries(AllIcons)
    .filter(([name]) => name !== "IconProps")
    .map(([name, icon]) => [name, icon as unknown as IconComponent]),
);
const NAMES = [...ICONS.keys()];

const SIZES = [16, 20, 24, 32, 48] as const;

type CopyFormat = "import" | "react" | "svg";
const FORMATS: readonly { id: CopyFormat; label: string; labelZh: string }[] = [
  { id: "import", label: "Import", labelZh: "Import" },
  { id: "react", label: "React", labelZh: "React" },
  { id: "svg", label: "SVG", labelZh: "SVG" },
];

/** SVG props for a weight. Zero passes nothing, so the glyph is the Geist drawing untouched. */
function weightProps(weight: number) {
  return weight > 0
    ? { stroke: "currentColor", strokeWidth: weight, overflow: "visible" }
    : ({} as Record<string, never>);
}

function toneClass(tone: ToneId): string {
  return TONES.find((entry) => entry.id === tone)?.className ?? "";
}

export function IconGallery() {
  const { isZh, t } = useDesignLocale();
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState<CategoryId | "all">("all");
  const [size, setSize] = React.useState<number>(24);
  const [weight, setWeight] = React.useState(0);
  const [tone, setTone] = React.useState<ToneId>("inherit");
  const [format, setFormat] = React.useState<CopyFormat>("import");
  const [selected, setSelected] = React.useState<string | null>(null);
  const [flash, setFlash] = React.useState<{ name: string; format: CopyFormat } | null>(null);
  const { copy } = useCopy();

  const style: IconStyle = React.useMemo(() => ({ size, weight, tone }), [size, weight, tone]);

  const counts = React.useMemo(() => {
    const byCategory = new Map<string, number>();
    for (const name of NAMES) {
      const id = categoryOf(name);
      byCategory.set(id, (byCategory.get(id) ?? 0) + 1);
    }
    return byCategory;
  }, []);

  const deferredQuery = React.useDeferredValue(query);
  const filtered = React.useMemo(
    () => searchIcons(NAMES, deferredQuery, category),
    [deferredQuery, category],
  );
  const active = selected && filtered.includes(selected) ? selected : (filtered[0] ?? null);

  const flashTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    },
    [],
  );

  const handlePick = React.useCallback(
    (name: string, svg: SVGElement | null) => {
      setSelected(name);
      const text =
        format === "import"
          ? importSnippet(name)
          : format === "react"
            ? jsxSnippet(name, style)
            : svg
              ? tidySvg(svg.outerHTML)
              : "";
      if (!text) return;
      void copy(text, name);
      setFlash({ name, format });
      if (flashTimer.current) clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setFlash(null), 1500);
    },
    [copy, format, style],
  );

  const flashBadgeLabel = React.useMemo(() => {
    if (!flash) return null;
    const entry = FORMATS.find((item) => item.id === flash.format);
    const fmt = isZh ? (entry?.labelZh ?? "") : (entry?.label ?? "");
    return isZh ? `已复制 ${fmt}` : `Copied ${fmt}`;
  }, [flash, isZh]);

  return (
    <div className="flex flex-col gap-5">
      {/* Studio 2-row control panel */}
      <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-hairline bg-muted/20 p-3.5">
        {/* Row 1: Search + count + Copy format + Size + Weight + Tone */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <div className="flex min-w-0 flex-1 basis-60 items-center gap-2.5">
            <Input
              aria-label={t("Search icons", "搜索图标")}
              clearLabel={t("Clear search", "清空搜索")}
              clearOnEscape
              clearable
              onClear={() => setQuery("")}
              onValueChange={setQuery}
              placeholder={t(
                "Search icons — “close”, “trash”, “arrow up”…",
                "搜索图标 — 支持“关闭”、“删除”、“搜索”、“箭头”…",
              )}
              prefix={<Search size={16} />}
              size="sm"
              value={query}
              wrapperClassName="min-w-0 flex-1"
            />
            <span
              aria-live="polite"
              className="shrink-0 whitespace-nowrap rounded-[var(--radius-md)] border border-hairline bg-background px-2 py-1 font-mono text-muted-foreground text-xs tabular-nums"
            >
              {filtered.length === NAMES.length
                ? `${NAMES.length}`
                : `${filtered.length} / ${NAMES.length}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <InlineControl label={t("Copy", "复制")}>
              <ToggleGroup
                aria-label={t("Copy format", "点击复制格式")}
                onValueChange={(value) => {
                  if (typeof value === "string" && value) setFormat(value as CopyFormat);
                }}
                size="sm"
                type="single"
                value={format}
              >
                {FORMATS.map((option) => (
                  <ToggleGroupItem
                    className="shrink-0 whitespace-nowrap"
                    key={option.id}
                    value={option.id}
                  >
                    {isZh ? option.labelZh : option.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </InlineControl>

            <InlineControl label={t("Size", "尺寸")}>
              <ToggleGroup
                aria-label={t("Icon size", "图标尺寸")}
                onValueChange={(value) => {
                  if (typeof value === "string" && value) setSize(Number(value));
                }}
                size="sm"
                type="single"
                value={String(size)}
              >
                {SIZES.map((option) => (
                  <ToggleGroupItem
                    className="shrink-0 whitespace-nowrap tabular-nums"
                    key={option}
                    value={String(option)}
                  >
                    {option}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </InlineControl>

            <InlineControl label={t("Weight", "字重")}>
              <div className="flex items-center gap-2">
                <Slider
                  aria-label={t("Stroke weight", "描边字重")}
                  max={1.5}
                  min={0}
                  onValueChange={(value: number) => setWeight(value)}
                  showValue={false}
                  step={0.25}
                  value={weight}
                  wrapperClassName="w-20"
                />
                <span className="w-9 shrink-0 whitespace-nowrap font-mono text-2xs text-muted-foreground tabular-nums">
                  {weight === 0 ? t("0", "默认") : `+${weight.toFixed(2)}`}
                </span>
              </div>
            </InlineControl>

            <InlineControl label={t("Tone", "色调")}>
              <ToggleGroup
                aria-label={t("Semantic tone", "语义色调")}
                onValueChange={(value) => {
                  if (typeof value === "string" && value) setTone(value as ToneId);
                }}
                size="sm"
                type="single"
                value={tone}
              >
                {TONES.map((option) => {
                  const toneLabel = isZh ? option.labelZh : option.label;
                  return (
                    <ToggleGroupItem aria-label={toneLabel} key={option.id} value={option.id}>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-3 rounded-full bg-current",
                          option.className ?? "text-foreground",
                        )}
                      />
                      <span className="sr-only">{toneLabel}</span>
                    </ToggleGroupItem>
                  );
                })}
              </ToggleGroup>
            </InlineControl>
          </div>
        </div>

        {/* Row 2: Horizontal category filter pills */}
        <div className="-mx-1 overflow-x-auto border-hairline border-t px-1 pt-2.5 md:mx-0 md:overflow-visible md:px-0">
          <ToggleGroup
            aria-label={t("Icon category", "图标分类")}
            className="md:max-w-full md:flex-wrap md:justify-start"
            onValueChange={(value) => {
              if (typeof value === "string" && value) setCategory(value as CategoryId | "all");
            }}
            size="sm"
            type="single"
            value={category}
          >
            <ToggleGroupItem className="shrink-0 whitespace-nowrap" value="all">
              {t("All", "全部")}
              <span className="ms-1 text-muted-foreground tabular-nums">{NAMES.length}</span>
            </ToggleGroupItem>
            {CATEGORIES.map((entry) => (
              <ToggleGroupItem
                className="shrink-0 whitespace-nowrap"
                key={entry.id}
                value={entry.id}
              >
                {isZh ? entry.labelZh : entry.shortLabel}
                <span className="ms-1 text-muted-foreground tabular-nums">
                  {counts.get(entry.id)}
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </div>

      {/* Main studio body: Icon grid ALWAYS first, sticky inspector second */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[var(--radius-lg)] border border-hairline bg-hairline sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6">
            {filtered.map((name) => {
              const Icon = ICONS.get(name);
              if (!Icon) return null;
              return (
                <IconCell
                  flashed={flash?.name === name ? flashBadgeLabel : null}
                  icon={Icon}
                  key={name}
                  name={name}
                  onPick={handlePick}
                  selected={active === name}
                  size={size}
                  tone={tone}
                  weight={weight}
                />
              );
            })}
            {filtered.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center gap-2 bg-card px-6 py-16 text-center">
                <p className="m-0 text-foreground text-sm">
                  {isZh
                    ? `未找到匹配「${query}」${category === "all" ? "" : "（当前分类下）"}的图标`
                    : `No icons match “${query}”${category === "all" ? "" : " in this category"}.`}
                </p>
                {(query || category !== "all") && (
                  <Button
                    onClick={() => {
                      setQuery("");
                      setCategory("all");
                    }}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {t("Reset filters", "重置筛选条件")}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          {active ? (
            <IconDetail
              icon={ICONS.get(active)}
              name={active}
              size={size}
              style={style}
              weight={weight}
            />
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function InlineControl({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="shrink-0 whitespace-nowrap text-muted-foreground text-xs">{label}</span>
      <div className="flex min-w-0 items-center">{children}</div>
    </div>
  );
}

const IconCell = React.memo(function IconCell({
  name,
  icon: Icon,
  size,
  weight,
  tone,
  selected,
  flashed,
  onPick,
}: {
  name: string;
  icon: IconComponent;
  size: number;
  weight: number;
  tone: ToneId;
  selected: boolean;
  flashed: string | null;
  onPick: (name: string, svg: SVGElement | null) => void;
}) {
  return (
    <Button
      aria-label={name}
      aria-pressed={selected}
      className={cn(
        "group relative h-24 flex-col gap-0 rounded-none bg-card p-2.5 text-foreground [contain-intrinsic-size:auto_6rem] [content-visibility:auto] focus-visible:z-10",
        selected && "bg-accent",
      )}
      onClick={(event) => onPick(name, event.currentTarget.querySelector("svg"))}
      variant="ghost"
    >
      <span
        className={cn(
          "mb-1.5 flex min-h-0 flex-1 items-center justify-center overflow-hidden",
          toneClass(tone),
        )}
      >
        <Icon className="shrink-0" size={size} {...weightProps(weight)} />
      </span>
      <span className="line-clamp-1 w-full truncate px-1 text-center font-medium text-2xs text-muted-foreground leading-tight transition-colors group-hover:text-current">
        {name}
      </span>

      {flashed ? (
        <span className="absolute inset-0 flex items-center justify-center gap-1.5 bg-background/85 px-2 font-medium text-foreground text-xs backdrop-blur-sm">
          <Check className="shrink-0 text-success-strong" size={14} />
          <span className="truncate">{flashed}</span>
        </span>
      ) : null}
    </Button>
  );
});

function IconDetail({
  name,
  icon: Icon,
  size,
  weight,
  style,
}: {
  name: string;
  icon: IconComponent | undefined;
  size: number;
  weight: number;
  style: IconStyle;
}) {
  const { isZh, t } = useDesignLocale();
  const previewRef = React.useRef<HTMLDivElement>(null);
  const [svg, setSvg] = React.useState("");
  const { copied, copy } = useCopy();

  // Read SVG directly from the rendered glyph so size and weight match 1:1.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-read whenever the drawing changes
  React.useEffect(() => {
    const element = previewRef.current?.querySelector("svg");
    setSvg(element ? tidySvg(element.outerHTML) : "");
  }, [name, size, weight]);

  if (!Icon) return null;

  const category = CATEGORIES.find((entry) => entry.id === categoryOf(name));
  const snippets: { key: string; label: string; text: string }[] = [
    { key: "import", label: t("Import statement", "导入语句"), text: importSnippet(name) },
    { key: "react", label: t("React JSX", "React 组件"), text: jsxSnippet(name, style) },
    { key: "svg", label: t("Clean SVG", "纯净 SVG"), text: svg },
  ];

  return (
    <div className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-hairline bg-card">
      <div
        className={cn(
          "bg-dot-matrix flex h-32 items-center justify-center border-hairline border-b bg-background",
          toneClass(style.tone),
        )}
        ref={previewRef}
      >
        <Icon size={size} {...weightProps(weight)} />
      </div>

      <div className="flex items-start justify-between gap-3 px-4 pt-3.5">
        <div className="min-w-0">
          <p className="m-0 truncate font-medium text-foreground text-sm">{name}</p>
          <p className="m-0 text-muted-foreground text-xs">
            {isZh ? category?.fullLabelZh : category?.label}
          </p>
        </div>
        <Button
          className="shrink-0 whitespace-nowrap"
          onClick={() => void copy(name, "name")}
          size="sm"
          type="button"
          variant="ghost"
        >
          {copied === "name" ? <Check size={14} /> : <Copy size={14} />}
          {copied === "name" ? t("Copied", "已复制") : t("Name", "复制名称")}
        </Button>
      </div>

      <div className="flex flex-col gap-2.5 p-4">
        {snippets.map((snippet) => (
          <div className="min-w-0" key={snippet.key}>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-muted-foreground text-xs">{snippet.label}</span>
              <Button
                aria-label={
                  isZh ? `复制 ${name} 的${snippet.label}` : `Copy ${snippet.label} for ${name}`
                }
                className="shrink-0 whitespace-nowrap"
                disabled={!snippet.text}
                onClick={() => void copy(snippet.text, snippet.key)}
                size="tiny"
                type="button"
                variant="ghost"
              >
                {copied === snippet.key ? <Check size={12} /> : <Copy size={12} />}
                {copied === snippet.key ? t("Copied", "已复制") : t("Copy", "复制")}
              </Button>
            </div>
            <pre className="m-0 max-h-36 overflow-auto whitespace-pre-wrap break-all rounded-[var(--radius-md)] border border-hairline bg-background p-2.5 font-mono text-foreground text-xs leading-relaxed">
              <code>{snippet.text || " "}</code>
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
