"use client";

import { MagnifyingGlass } from "@nebutra/icons";
import { useTheme } from "@nebutra/tokens";
import { EmptyState } from "@nebutra/ui/layout";
import { Button, FilterPills, Input, Toaster } from "@nebutra/ui/primitives";
import { Fragment, useDeferredValue, useEffect, useMemo, useState } from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { type BlockEntry, ShowcaseBlock } from "@/components/showcase-block";
import { ShowcaseCard } from "@/components/showcase-card";
import { GraduationRules } from "@/components/showcase-graduation";
import type { ShowcaseItem } from "@/lib/showcase";
import {
  type CardItem,
  filterItems,
  type ShowcaseStatus,
  type ShowcaseTier,
  TIERS,
} from "@/lib/showcase-model";

type Tier = ShowcaseTier | "all";
type Status = ShowcaseStatus | "all";

const STATUS_VALUES: readonly Status[] = ["all", "stable", "experimental", "lab"];

const TIER_TITLES_ZH: Record<ShowcaseTier, string> = {
  core: "核心原语 Core",
  patterns: "交互模式 Patterns",
  blocks: "业务区块 Blocks",
  expressive: "表现力动效 Expressive",
  lab: "孵化实验室 Lab",
};

const TIER_BLURBS_ZH: Record<ShowcaseTier, string> = {
  core: "按 1:1 真实尺寸渲染的基础表单、浮层与反馈原语。",
  patterns: "由核心原语组合而成的多部件复合交互模式。",
  blocks: "直接取自生产应用的完整界面区块，可按原尺寸检视与复制源码。",
  expressive: "通过全部五项毕业门禁、允许进入生产界面的表现力组件。",
  lab: "尚未满足全部毕业门禁的实验性视觉效果，明确隔离标注。",
};

const GRID = "grid grid-flow-dense grid-cols-1 gap-4 @min-[576px]/grid:grid-cols-6";

function readParams(): { tier: Tier; status: Status; query: string } {
  const params = new URLSearchParams(window.location.search);
  const tier = params.get("tier") as Tier | null;
  const status = params.get("status") as Status | null;
  return {
    tier: tier && TIERS.some((t) => t.id === tier) ? tier : "all",
    status: status && STATUS_VALUES.includes(status) ? status : "all",
    query: params.get("q") ?? "",
  };
}

const SIZE_RANK = { S: 0, entry: 0, M: 1, L: 2 } as const;

/** Group an already-sorted list into runs of the same category, keeping the catalog's order. */
function byCategory(items: ShowcaseItem[]): { category: string; items: ShowcaseItem[] }[] {
  const groups: { category: string; items: ShowcaseItem[] }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.category === item.category) last.items.push(item);
    else groups.push({ category: item.category, items: [item] });
  }
  // Small cards first so rows fill; Array.sort is stable, so the catalog order holds within a size.
  for (const group of groups) group.items.sort((a, b) => SIZE_RANK[a.size] - SIZE_RANK[b.size]);
  return groups;
}

export function ShowcaseBrowser({
  items,
  blocks,
}: {
  items: ShowcaseItem[];
  blocks: BlockEntry[];
}) {
  const { isZh, t } = useDesignLocale();
  const { resolvedTheme } = useTheme();
  const [tier, setTier] = useState<Tier>("all");
  const [status, setStatus] = useState<Status>("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  // Read the URL after mount, so the server render and the first client render agree.
  useEffect(() => {
    const initial = readParams();
    setTier(initial.tier);
    setStatus(initial.status);
    setQuery(initial.query);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (tier !== "all") params.set("tier", tier);
    if (status !== "all") params.set("status", status);
    if (deferredQuery.trim()) params.set("q", deferredQuery.trim());
    const search = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${search ? `?${search}` : ""}`,
    );
  }, [tier, status, deferredQuery]);

  const all = useMemo<(CardItem & { kind: "item" | "block"; index: number })[]>(
    () => [
      ...items.map((item, index) => ({ ...item, kind: "item" as const, index })),
      ...blocks.map((block, index) => ({
        id: block.id,
        title: block.title,
        tier: "blocks" as const,
        status: block.status,
        category: block.product,
        kind: "block" as const,
        index,
      })),
    ],
    [items, blocks],
  );

  // Tier counts respect the other two filters, so a pill never promises more than it shows.
  const countsFor = useMemo(() => {
    const scoped = filterItems(all, { tier: "all", status, query: deferredQuery });
    const counts = new Map<ShowcaseTier, number>();
    for (const row of scoped) counts.set(row.tier, (counts.get(row.tier) ?? 0) + 1);
    return counts;
  }, [all, status, deferredQuery]);

  const visible = useMemo(
    () => filterItems(all, { tier, status, query: deferredQuery }),
    [all, tier, status, deferredQuery],
  );
  const visibleIds = useMemo(
    () => new Set(visible.map((row) => `${row.kind}:${row.id}`)),
    [visible],
  );

  const tierPills = [
    {
      value: "all",
      label: t("All", "全部"),
      count: [...countsFor.values()].reduce((a, b) => a + b, 0),
    },
    ...TIERS.map((tierEntry) => ({
      value: tierEntry.id,
      label: isZh ? TIER_TITLES_ZH[tierEntry.id] : tierEntry.title,
      count: countsFor.get(tierEntry.id) ?? 0,
    })),
  ];

  const statusPills: { value: Status; label: string }[] = [
    { value: "all", label: t("Any status", "全部状态") },
    { value: "stable", label: t("Stable", "稳定") },
    { value: "experimental", label: t("Experimental", "实验") },
    { value: "lab", label: t("Lab", "实验室") },
  ];

  return (
    <div className="flex flex-col">
      <Toaster theme={resolvedTheme === "dark" ? "dark" : "light"} />
      <div className="sticky top-28 lg:top-16 z-20 -mx-4 flex flex-col gap-3 border-hairline border-b bg-background/95 px-4 py-4 md:-mx-8 md:px-8 lg:-mx-12 lg:px-12">
        <div className="max-w-md">
          <Input
            aria-label={t("Search the showcase", "搜索展厅组件与区块")}
            clearable
            onClear={() => setQuery("")}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("Search components and blocks…", "搜索组件、模式与业务区块…")}
            prefix={<MagnifyingGlass aria-hidden="true" />}
            type="search"
            value={query}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
          <FilterPills
            onValueChange={(value) => setTier(value as Tier)}
            options={tierPills}
            size="sm"
            value={tier}
          />
          <FilterPills
            onValueChange={(value) => setStatus(value as Status)}
            options={statusPills}
            size="sm"
            value={status}
            variant="subtle"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="py-12">
          <EmptyState
            action={
              <Button
                onClick={() => {
                  setTier("all");
                  setStatus("all");
                  setQuery("");
                }}
                size="sm"
                variant="outline"
              >
                {t("Reset filters", "重置筛选条件")}
              </Button>
            }
            description={t(
              "Try a shorter search, or clear the tier and status filters.",
              "尝试缩短关键词，或重置分层与状态筛选器。",
            )}
            title={t("Nothing matches", "未找到匹配项")}
          />
        </div>
      ) : null}

      {TIERS.map((tierEntry) => {
        const tierItems = items.filter(
          (item) => item.tier === tierEntry.id && visibleIds.has(`item:${item.id}`),
        );
        const tierBlocks =
          tierEntry.id === "blocks"
            ? blocks.filter((block) => visibleIds.has(`block:${block.id}`))
            : [];
        if (!tierItems.length && !tierBlocks.length) return null;

        return (
          <section
            aria-labelledby={`${tierEntry.id}-title`}
            className="@container/grid scroll-mt-36 border-hairline border-t py-12 first:border-t-0"
            id={tierEntry.id}
            key={tierEntry.id}
          >
            <h2
              className="text-2xl text-foreground tracking-heading [font-weight:var(--font-weight-heading,600)]"
              id={`${tierEntry.id}-title`}
            >
              {isZh ? TIER_TITLES_ZH[tierEntry.id] : tierEntry.title}
              <span className="ms-3 font-normal text-base text-muted-foreground tabular-nums">
                {tierItems.length + tierBlocks.length}
              </span>
            </h2>
            <p className="mt-2 mb-8 max-w-2xl text-neutral-11 text-sm leading-relaxed">
              {isZh ? TIER_BLURBS_ZH[tierEntry.id] : tierEntry.blurb}
            </p>

            {tierEntry.id === "lab" ? <LabBar /> : null}

            {tierBlocks.length ? (
              <ul className={GRID}>
                {tierBlocks.map((block) => (
                  <ShowcaseBlock block={block} key={block.id} />
                ))}
              </ul>
            ) : null}

            {byCategory(tierItems).map((group) => (
              <Fragment key={group.category}>
                <h3 className="mt-10 mb-4 text-muted-foreground text-sm first:mt-0">
                  {group.category}
                </h3>
                <ul className={GRID}>
                  {group.items.map((item) => (
                    <ShowcaseCard item={item} key={item.id} />
                  ))}
                </ul>
              </Fragment>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function LabBar() {
  const { t } = useDesignLocale();
  return (
    <div className="mb-8 flex max-w-2xl flex-col gap-4 rounded-[var(--radius-lg)] border border-hairline bg-muted/20 p-5">
      <p className="m-0 font-medium text-foreground text-sm">
        {t("How an effect leaves the Lab", "实验室动效晋升生产标准")}
      </p>
      <GraduationRules />
      <p className="m-0 text-muted-foreground text-xs">
        {t(
          "All five must hold. Each card names what it still lacks; its page shows the evidence.",
          "五项门禁必须全部通过方可晋升核心库；每张卡片均公开标注其当前缺失项。",
        )}
      </p>
    </div>
  );
}
