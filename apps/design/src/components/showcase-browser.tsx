"use client";

import { MagnifyingGlass } from "@nebutra/icons";
import { EmptyState } from "@nebutra/ui/layout";
import { Button, FilterPills, Input } from "@nebutra/ui/primitives";
import { Fragment, useDeferredValue, useEffect, useMemo, useState } from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { type BlockEntry, ShowcaseBlock } from "@/components/showcase-block";
import { ShowcaseCard } from "@/components/showcase-card";
import { CATEGORY_TITLE_ZH, TIER_TITLE_ZH } from "@/components/showcase-status";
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

const TIER_SECTION_TITLES_ZH: Record<ShowcaseTier, string> = {
  core: "核心原语 (Core)",
  patterns: "交互模式 (Patterns)",
  blocks: "业务区块 (Blocks)",
  expressive: "表现力层 (Expressive)",
  lab: "孵化实验室 (Lab)",
};

const TIER_BLURBS_ZH: Record<ShowcaseTier, string> = {
  core: "按 1:1 真实尺寸渲染的基础表单、浮层与反馈原语，所有日常界面的静默基石。",
  patterns: "由核心原语组合而成的多部件复合交互模式与页面骨架。",
  blocks: "直接取自生产应用的完整界面区块，支持原尺寸交互预览与一键复制源码。",
  expressive: "通过全部五项性能与无障碍门禁、允许进入生产界面的表现力组件。",
  lab: "供评估与试用的实验性视觉效果，待补齐门禁指标后晋升表现力层。",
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
  const [tier, setTier] = useState<Tier>("all");
  const [status, setStatus] = useState<Status>("all");
  const [query, setQuery] = useState("");
  const [labExpanded, setLabExpanded] = useState(false);
  const deferredQuery = useDeferredValue(query);

  // Read the URL after mount, so the server render and the first client render agree.
  useEffect(() => {
    const initial = readParams();
    setTier(initial.tier);
    setStatus(initial.status);
    setQuery(initial.query);
    if (initial.tier === "lab" || initial.status === "lab") {
      setLabExpanded(true);
    }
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
      ...items.map((item, index) => ({
        ...item,
        category: `${item.category} ${CATEGORY_TITLE_ZH[item.category] ?? ""}`,
        kind: "item" as const,
        index,
      })),
      ...blocks.map((block, index) => ({
        id: block.id,
        title: `${block.title} ${block.titleZh}`,
        tier: "blocks" as const,
        status: block.status,
        category: `${block.product} ${block.productZh}`,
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

  const handleTierChange = (next: Tier) => {
    setTier(next);
    if (next === "lab") {
      setLabExpanded(true);
      if (status !== "all" && status !== "lab") setStatus("all");
    } else if (next !== "all" && status === "lab") {
      setStatus("all");
    }
  };

  const handleStatusChange = (next: Status) => {
    setStatus(next);
    if (next === "lab") {
      setLabExpanded(true);
      if (tier !== "all" && tier !== "lab") setTier("all");
    } else if (next !== "all" && tier === "lab") {
      setTier("all");
    }
  };

  const tierPills = [
    {
      value: "all",
      label: t("All", "全部"),
      count: [...countsFor.values()].reduce((a, b) => a + b, 0),
    },
    ...TIERS.map((tierEntry) => ({
      value: tierEntry.id,
      label: isZh ? TIER_TITLE_ZH[tierEntry.id] : tierEntry.title,
      count: countsFor.get(tierEntry.id) ?? 0,
    })),
  ];

  const statusPills: { value: Status; label: string }[] = [
    { value: "all", label: t("Any status", "全部状态") },
    { value: "stable", label: t("Stable", "稳定") },
    { value: "experimental", label: t("Experimental", "实验") },
    { value: "lab", label: t("Lab", "实验室") },
  ];

  const hasActiveQuery = deferredQuery.trim().length > 0;

  return (
    <div className="flex flex-col">
      <div className="sticky top-28 z-20 -mx-4 flex flex-wrap items-center justify-between gap-3 border-hairline border-t border-b bg-background/95 px-4 py-3 backdrop-blur-sm md:-mx-8 md:px-8 lg:top-16 lg:-mx-12 lg:px-12">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          <FilterPills
            onValueChange={(value) => handleTierChange(value as Tier)}
            options={tierPills}
            size="sm"
            value={tier}
          />
          <FilterPills
            onValueChange={(value) => handleStatusChange(value as Status)}
            options={statusPills}
            size="sm"
            value={status}
            variant="subtle"
          />
        </div>
        <div className="w-full sm:w-60">
          <Input
            aria-label={t("Search the showcase", "搜索展厅组件与区块")}
            clearable
            onChange={(event) => setQuery(event.target.value)}
            onClear={() => setQuery("")}
            placeholder={t("Filter showcase…", "搜索组件、模式与区块…")}
            prefix={<MagnifyingGlass aria-hidden="true" />}
            size="sm"
            type="search"
            value={query}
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

        const isCollapsedLab =
          tierEntry.id === "lab" &&
          tier === "all" &&
          status === "all" &&
          !hasActiveQuery &&
          !labExpanded;

        return (
          <section
            aria-labelledby={`${tierEntry.id}-title`}
            className="@container/grid scroll-mt-36 border-hairline border-t py-11 first:border-t-0"
            id={tierEntry.id}
            key={tierEntry.id}
          >
            <h2
              className="m-0 text-2xl text-foreground tracking-heading [font-weight:var(--font-weight-heading,600)]"
              id={`${tierEntry.id}-title`}
            >
              {isZh ? TIER_SECTION_TITLES_ZH[tierEntry.id] : tierEntry.title}
              <span className="ms-3 font-normal text-base text-muted-foreground tabular-nums">
                {tierItems.length + tierBlocks.length}
              </span>
            </h2>
            <p className="mt-2 mb-7 max-w-2xl text-neutral-11 text-sm leading-relaxed">
              {isZh ? TIER_BLURBS_ZH[tierEntry.id] : tierEntry.blurb}
            </p>

            {isCollapsedLab ? (
              <div className="bg-dot-matrix flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-hairline bg-card px-5 py-4">
                <p className="m-0 text-neutral-11 text-sm">
                  {t(
                    `${tierItems.length} incubating visual effects and canvas specimens are grouped here off the default scroll path.`,
                    `${tierItems.length} 个实验性视觉特效与画布组件已默认收起，避免干扰核心生产原语浏览。`,
                  )}
                </p>
                <Button onClick={() => setLabExpanded(true)} size="sm" variant="outline">
                  {t(
                    `Browse ${tierItems.length} Lab specimens`,
                    `展开全部 ${tierItems.length} 个实验室组件`,
                  )}
                </Button>
              </div>
            ) : (
              <>
                {tierBlocks.length ? (
                  <ul className={`m-0 list-none p-0 ${GRID}`}>
                    {tierBlocks.map((block) => (
                      <ShowcaseBlock block={block} key={block.id} />
                    ))}
                  </ul>
                ) : null}

                {byCategory(tierItems).map((group) => (
                  <Fragment key={group.category}>
                    <h3 className="mt-9 mb-4 text-muted-foreground text-sm first:mt-0">
                      {isZh
                        ? (CATEGORY_TITLE_ZH[group.category] ?? group.category)
                        : group.category}
                    </h3>
                    <ul className={`m-0 list-none p-0 ${GRID}`}>
                      {group.items.map((item) => (
                        <ShowcaseCard item={item} key={item.id} />
                      ))}
                    </ul>
                  </Fragment>
                ))}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
