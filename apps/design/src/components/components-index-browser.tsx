"use client";

import { MagnifyingGlass } from "@nebutra/icons";
import { EmptyState } from "@nebutra/ui/layout";
import { Button, FilterPills, Input } from "@nebutra/ui/primitives";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { COMPONENT_BLURBS_ZH, getComponentBlurb } from "@/lib/components/blurbs-zh";
import { ComponentPreview } from "@/lib/components/previews";
import type { ComponentEntry, GroupId } from "@/lib/components/registry";
import { translateSectionLabel } from "@/lib/i18n-labels";

export interface ComponentsGroupData {
  id: GroupId;
  label: string;
  note: string;
  importPath: string;
  entries: ComponentEntry[];
}

const GROUP_NOTES_ZH: Record<GroupId, string> = {
  primitives: "底层无头控件与 Base UI / Radix 封装，是业务产品界面的默认导入入口。",
  components: "组合式业务构件与精选兼容层。",
  patterns: "多部件复合范式——卡片栈、终端、仪表盘与富交互面板。",
  layout: "页面级骨架与四态标准页面状态容器。",
};

export function ComponentsIndexBrowser({ groups }: { groups: readonly ComponentsGroupData[] }) {
  const router = useRouter();
  const { isZh, t } = useDesignLocale();
  const [query, setQuery] = React.useState("");
  const [selectedGroup, setSelectedGroup] = React.useState<"all" | GroupId>("all");

  const deferredQuery = React.useDeferredValue(query);
  const normalizedQuery = deferredQuery.trim().toLowerCase();

  const matchesQuery = React.useCallback(
    (entry: ComponentEntry) => {
      if (!normalizedQuery) return true;
      const zhBlurb = COMPONENT_BLURBS_ZH[entry.slug] ?? "";
      const haystack =
        `${entry.name} ${entry.slug} ${entry.blurb} ${zhBlurb} ${entry.covers.join(" ")}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    },
    [normalizedQuery],
  );

  const countsByGroup = React.useMemo(() => {
    const map = new Map<GroupId, number>();
    for (const group of groups) {
      map.set(group.id, group.entries.filter(matchesQuery).length);
    }
    return map;
  }, [groups, matchesQuery]);

  const totalMatched = [...countsByGroup.values()].reduce((sum, n) => sum + n, 0);

  const groupPills = [
    {
      value: "all",
      label: t("All", "全部"),
      count: totalMatched,
    },
    ...groups
      .filter((group) => group.entries.length > 0)
      .map((group) => ({
        value: group.id,
        label: translateSectionLabel(group.label, isZh),
        count: countsByGroup.get(group.id) ?? 0,
      })),
  ];

  const visibleGroups = groups.filter(
    (group) => selectedGroup === "all" || group.id === selectedGroup,
  );

  const hasAnyVisibleCards = visibleGroups.some((group) => group.entries.some(matchesQuery));

  let cumulativeCards = 0;

  return (
    <div className="flex flex-col gap-10">
      <div className="sticky top-28 lg:top-16 z-20 -mx-4 flex flex-col gap-3 border-hairline border-b bg-background/95 px-4 py-4 md:-mx-8 md:px-8 lg:-mx-12 lg:px-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="w-full max-w-md">
            <Input
              aria-label={t("Search components", "搜索组件")}
              clearable
              onClear={() => setQuery("")}
              onValueChange={setQuery}
              placeholder={t(
                "Filter by component name, export, or role…",
                "按组件名、导出符号或用途实时筛选…",
              )}
              prefix={<MagnifyingGlass aria-hidden="true" />}
              type="search"
              value={query}
            />
          </div>
          <FilterPills
            onValueChange={(next) => setSelectedGroup(next as "all" | GroupId)}
            options={groupPills}
            size="sm"
            value={selectedGroup}
          />
        </div>
      </div>

      {!hasAnyVisibleCards ? (
        <EmptyState
          action={
            <Button
              onClick={() => {
                setQuery("");
                setSelectedGroup("all");
              }}
              size="sm"
              variant="outline"
            >
              {t("Clear filters", "清除筛选条件")}
            </Button>
          }
          description={t(
            "Try a shorter keyword or switch back to All groups.",
            "尝试缩短搜索词，或切回“全部”分组查看。",
          )}
          title={t(`No component matches “${query}”`, `未找到匹配“${query}”的组件`)}
        />
      ) : null}

      {visibleGroups.map((group) => {
        const filteredEntries = group.entries.filter(matchesQuery);
        if (filteredEntries.length === 0) {
          return null;
        }

        return (
          <section
            aria-labelledby={`${group.id}-heading`}
            className="scroll-mt-36 flex flex-col gap-6"
            id={group.id}
            key={group.id}
          >
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2
                  className="m-0 text-foreground text-xl tracking-heading"
                  id={`${group.id}-heading`}
                >
                  {translateSectionLabel(group.label, isZh)}
                  <span className="ms-2.5 font-normal text-muted-foreground text-sm tabular-nums">
                    {filteredEntries.length}
                  </span>
                </h2>
                <code className="font-mono text-muted-foreground text-xs">{group.importPath}</code>
              </div>
              <p className="m-0 max-w-prose text-muted-foreground text-sm">
                {isZh ? GROUP_NOTES_ZH[group.id] : group.note}
              </p>
            </div>

            <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
              {filteredEntries.map((entry) => {
                const cardIndex = cumulativeCards++;
                const eager = cardIndex < 12;
                const href = `/components/${entry.slug}`;
                const extraCount = entry.covers.length - 1;
                return (
                  <li
                    className={
                      eager
                        ? undefined
                        : "[contain-intrinsic-size:auto_224px] [content-visibility:auto]"
                    }
                    key={entry.slug}
                  >
                    <Link
                      className="flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-hairline bg-muted/30 no-underline shadow-ambient-sm transition-[border-color,box-shadow,transform,scale] duration-flow ease-out hover:border-input hover:shadow-ambient-md active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100"
                      href={href}
                      onMouseEnter={() => router.prefetch(href)}
                      prefetch={false}
                    >
                      <div className="bg-dot-matrix flex min-h-[116px] items-center justify-center border-hairline border-b bg-card px-4 py-5">
                        <DeferredSpecimen eager={eager} name={entry.name} slug={entry.slug} />
                      </div>
                      <div className="flex flex-1 flex-col gap-1.5 p-4">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="min-w-0 truncate font-medium text-foreground text-sm">
                            {entry.name}
                          </span>
                          {extraCount > 0 ? (
                            <span className="shrink-0 whitespace-nowrap rounded-sm bg-muted px-1.5 py-0.5 font-mono text-2xs text-muted-foreground tabular-nums">
                              {t(`+${extraCount} parts`, `+${extraCount} 子组件`)}
                            </span>
                          ) : null}
                        </div>
                        <span className="text-muted-foreground text-xs leading-relaxed">
                          {getComponentBlurb(entry, isZh)}
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function DeferredSpecimen({ name, slug, eager }: { name: string; slug: string; eager: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = React.useState(eager);

  React.useEffect(() => {
    if (eager || visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, visible]);

  return (
    <div
      className="pointer-events-none flex w-full items-center justify-center [&>*]:justify-center"
      ref={ref}
    >
      {eager || visible ? (
        <ComponentPreview name={name} slug={slug} />
      ) : (
        <div aria-hidden="true" className="h-8 w-28 rounded-[var(--radius-md)] bg-muted/45" />
      )}
    </div>
  );
}
