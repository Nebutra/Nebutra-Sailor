"use client";

import { ArrowUpRight, MagnifyingGlass } from "@nebutra/icons";
import { EmptyState } from "@nebutra/ui/layout";
import { Badge, Button, Input } from "@nebutra/ui/primitives";
import { LayoutGroup, MotionConfig, motion } from "@nebutra/ui/shared/animation/motion";
import { cn } from "@nebutra/ui/utils";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { VcOrg } from "@/lib/constants/vc";
import { VcLogo } from "./VcLogo";

const PAGE = 60;
const SECTOR_PREVIEW = 14;

type Variant = "deals" | "global";
type Sort = "total" | "founded" | "name";

/** Card labels, resolved once by the directory from `solutionsCatalog.vcDirectory`. */
interface CardCopy {
  totalDeals: string;
  founded: string;
  visitSite: string;
}

/**
 * Reads `solutionsCatalog.vcDirectory` with useTranslations — the server parent
 * wraps it in a NextIntlClientProvider carrying just that subtree.
 */
export interface VcDirectoryProps {
  orgs: VcOrg[];
  sectors: string[];
  types: string[];
  variant: Variant;
  /** Base path for per-institution profile links, e.g. "/solutions/china-vc". */
  hrefBase: string;
}

type LocalizedHref = Parameters<typeof Link>[0]["href"];

function Chip({
  active,
  indicatorLayoutId,
  onClick,
  children,
}: {
  active: boolean;
  indicatorLayoutId?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const animated = Boolean(indicatorLayoutId);
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "relative rounded-full border px-3 py-1 text-xs font-medium transition-[background-color,border-color,color,transform,scale] duration-micro ease-out active:scale-[0.98] motion-reduce:transform-none motion-reduce:active:scale-100",
        active
          ? animated
            ? "border-transparent text-[color:hsl(var(--background))]"
            : "border-transparent bg-[color:hsl(var(--foreground))] text-[color:hsl(var(--background))]"
          : "border-border/60 text-neutral-11 hover:border-foreground/40 hover:text-neutral-12",
      )}
    >
      {animated && active ? (
        <motion.span
          layoutId={indicatorLayoutId}
          aria-hidden="true"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="pointer-events-none absolute inset-0 rounded-full bg-[color:hsl(var(--foreground))]"
        />
      ) : null}
      <span className="relative z-10">{children}</span>
    </button>
  );
}

function VcCard({
  org,
  c,
  variant,
  logoSrc,
  hrefBase,
}: {
  org: VcOrg;
  c: CardCopy;
  variant: Variant;
  logoSrc: string | null;
  hrefBase: string;
}) {
  return (
    <div className="group relative flex h-full flex-col rounded-[var(--radius-2xl)] border border-border/60 p-5 transition-colors hover:border-foreground/30">
      <div className="flex items-start gap-3">
        <VcLogo src={logoSrc} name={org.name} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base text-neutral-12" title={org.name}>
            <Link
              href={`${hrefBase}/${org.id}` as LocalizedHref}
              className="outline-none after:absolute after:inset-0 after:content-['']"
            >
              {org.name}
            </Link>
          </h3>
          <div className="mt-1 flex flex-wrap gap-1">
            {org.types.slice(0, 3).map((t) => (
              <Badge key={t} variant="outline" className="px-1.5 py-0 text-[0.65rem]">
                {t}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      {org.summary ? (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-neutral-11">{org.summary}</p>
      ) : null}

      {org.sectors.length ? (
        <div className="mt-3 flex flex-wrap gap-1">
          {org.sectors.slice(0, 4).map((s) => (
            <span
              key={s}
              className="rounded bg-muted/60 px-1.5 py-0.5 text-[0.65rem] text-neutral-11"
            >
              {s}
            </span>
          ))}
          {org.sectors.length > 4 ? (
            <span className="px-1 py-0.5 text-[0.65rem] text-muted-foreground">
              +{org.sectors.length - 4}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-between border-t border-border/40 pt-3">
        <div className="flex gap-4 text-xs text-neutral-11">
          {variant === "deals" ? (
            <span>
              {c.totalDeals} <strong className="text-neutral-12">{org.total ?? 0}</strong>
            </span>
          ) : (
            <>
              {org.region ? <span>{org.region}</span> : null}
              {org.founded ? (
                <span>
                  {c.founded} {org.founded}
                </span>
              ) : null}
            </>
          )}
        </div>
        {org.website ? (
          <a
            href={org.website}
            target="_blank"
            rel="noreferrer nofollow"
            className="relative z-10 inline-flex items-center gap-1 text-xs font-medium text-neutral-11 transition-colors hover:text-neutral-12"
          >
            {c.visitSite}
            <ArrowUpRight className="h-3 w-3" />
          </a>
        ) : null}
      </div>
    </div>
  );
}

export function VcDirectory({ orgs, sectors, types, variant, hrefBase }: VcDirectoryProps) {
  const t = useTranslations("solutionsCatalog.vcDirectory");
  const c = {
    searchPlaceholder: t("searchPlaceholder"),
    sectors: t("sectors"),
    types: t("types"),
    less: t("less"),
    sortLabel: t("sortLabel"),
    sortTotal: t("sortTotal"),
    sortFounded: t("sortFounded"),
    sortName: t("sortName"),
    loadMore: t("loadMore"),
    clear: t("clear"),
    noResults: t("noResults"),
  };
  const cardCopy: CardCopy = {
    totalDeals: t("totalDeals"),
    founded: t("founded"),
    visitSite: t("visitSite"),
  };
  const [query, setQuery] = useState("");
  const [activeSectors, setActiveSectors] = useState<Set<string>>(new Set());
  const [activeTypes, setActiveTypes] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<Sort>(variant === "deals" ? "total" : "name");
  const [showAllSectors, setShowAllSectors] = useState(false);
  const [visible, setVisible] = useState(PAGE);

  function toggle(set: Set<string>, setter: (s: Set<string>) => void, value: string) {
    const next = new Set(set);
    next.has(value) ? next.delete(value) : next.add(value);
    setter(next);
    setVisible(PAGE);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = orgs.filter((o) => {
      if (q && !o.name.toLowerCase().includes(q) && !o.summary.toLowerCase().includes(q))
        return false;
      if (activeSectors.size && !o.sectors.some((s) => activeSectors.has(s))) return false;
      if (activeTypes.size && !o.types.some((t) => activeTypes.has(t))) return false;
      return true;
    });
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "zh"));
    else if (sort === "founded") list.sort((a, b) => (b.founded ?? 0) - (a.founded ?? 0));
    else list.sort((a, b) => (b.total ?? 0) - (a.total ?? 0));
    return list;
  }, [orgs, query, activeSectors, activeTypes, sort]);

  const hasFilters = Boolean(query || activeSectors.size || activeTypes.size);
  const shownSectors = showAllSectors ? sectors : sectors.slice(0, SECTOR_PREVIEW);

  const sortOptions: [Sort, string][] =
    variant === "deals"
      ? [
          ["total", c.sortTotal],
          ["name", c.sortName],
        ]
      : [
          ["name", c.sortName],
          ["founded", c.sortFounded],
        ];

  return (
    <div className="mx-auto max-w-wide px-4 md:px-6">
      <div className="relative mb-5 max-w-xl">
        <MagnifyingGlass className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisible(PAGE);
          }}
          placeholder={c.searchPlaceholder}
          className="pl-9"
          aria-label={c.searchPlaceholder}
        />
      </div>

      <div className="mb-3">
        <span className="mr-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {c.sectors}
        </span>
        <div className="mt-2 flex flex-wrap gap-2">
          {shownSectors.map((s) => (
            <Chip
              key={s}
              active={activeSectors.has(s)}
              onClick={() => toggle(activeSectors, setActiveSectors, s)}
            >
              {s}
            </Chip>
          ))}
          {sectors.length > SECTOR_PREVIEW ? (
            <button
              type="button"
              onClick={() => setShowAllSectors((v) => !v)}
              className="rounded-full px-3 py-1 text-xs font-medium text-muted-foreground underline-offset-2 hover:underline"
            >
              {showAllSectors ? c.less : t("more", { count: sectors.length - SECTOR_PREVIEW })}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-5">
        <span className="mr-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {c.types}
        </span>
        <div className="mt-2 flex flex-wrap gap-2">
          {types.map((t) => (
            <Chip
              key={t}
              active={activeTypes.has(t)}
              onClick={() => toggle(activeTypes, setActiveTypes, t)}
            >
              {t}
            </Chip>
          ))}
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3 border-y border-border/40 py-3">
        <span className="text-sm font-medium text-neutral-12">
          {t("results", { count: filtered.length })}
        </span>
        <MotionConfig reducedMotion="user">
          <LayoutGroup id={`vc-sort-${variant}`}>
            <div className="ml-auto flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">{c.sortLabel}</span>
              {sortOptions.map(([key, label]) => (
                <Chip
                  key={key}
                  active={sort === key}
                  indicatorLayoutId={`vc-sort-pill-${variant}`}
                  onClick={() => setSort(key)}
                >
                  {label}
                </Chip>
              ))}
            </div>
          </LayoutGroup>
        </MotionConfig>
        {hasFilters ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveSectors(new Set());
              setActiveTypes(new Set());
              setVisible(PAGE);
            }}
            className="text-xs font-medium text-muted-foreground underline-offset-2 hover:underline"
          >
            {c.clear}
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          className="py-16"
          icon={<MagnifyingGlass className="h-6 w-6" />}
          title={c.noResults}
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.slice(0, visible).map((org) => (
              <VcCard
                key={org.id}
                org={org}
                c={cardCopy}
                variant={variant}
                logoSrc={org.logo ?? null}
                hrefBase={hrefBase}
              />
            ))}
          </div>
          {visible < filtered.length ? (
            <div className="mt-10 flex justify-center">
              <Button type="button" variant="outline" onClick={() => setVisible((v) => v + PAGE)}>
                {c.loadMore} ({filtered.length - visible})
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
