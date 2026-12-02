"use client";

/**
 * The persistent index of the whole system.
 *
 * The site has four groups — Design, Develop, Ecosystem, Resources — and the
 * rail shows the pages of the group the current URL belongs to; the header tabs
 * (`TopNav`) move between groups. Both `TopNav` and `SiteNav` measure the active
 * link via `useSlidingIndicator` so switching tabs or pages glides a shared pill
 * across items while preserving SSR-safe `bg-muted text-foreground` fallbacks.
 */

import { ArrowUpRight, Menu } from "@nebutra/icons";
import { Button, Sheet, SheetContent, SheetTitle, SheetTrigger } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { translateNavGroup, translateNavItemLabel, translateSectionLabel } from "@/lib/i18n-labels";
import { groupForPath, NAV_GROUPS, type NavGroupId } from "@/lib/nav-groups";
import { useSlidingIndicator } from "@/lib/use-sliding-indicator";

export interface NavItem {
  href: string;
  label: string;
  /** Words that find it in the palette without being its name. */
  keywords?: string;
  /** Not a page of this app: a plain file (llms.txt) or another site. */
  kind?: "file" | "external";
}

export interface NavSection {
  id: string;
  /** The top-level group whose rail shows it; "map" is the home-page menu. */
  group: NavGroupId | "map";
  label: string;
  /** Shown after the label — the count is the point, not decoration. */
  meta?: string;
  /** 2 nests the section under the one before it (the library's groups). */
  level?: 1 | 2;
  items: NavItem[];
}

function Section({
  section,
  pathname,
  onNavigate,
}: {
  section: NavSection;
  pathname: string;
  onNavigate?: (() => void) | undefined;
}) {
  const router = useRouter();
  const { isZh } = useDesignLocale();
  const nested = section.level === 2;
  const listRef = React.useRef<HTMLUListElement | null>(null);
  const indicator = useSlidingIndicator(listRef, 'a[aria-current="page"]', [pathname, isZh]);

  return (
    <div className={cn("flex flex-col", nested ? "pt-5" : "pt-8 first:pt-0")}>
      <div className="flex h-8 items-center justify-between gap-2 px-3">
        <span
          className={cn(
            "font-medium",
            nested ? "text-muted-foreground text-xs" : "text-foreground text-sm",
          )}
        >
          {translateSectionLabel(section.label, isZh)}
        </span>
        {section.meta ? (
          <span className="text-muted-foreground text-xs tabular-nums">{section.meta}</span>
        ) : null}
      </div>
      <ul
        className="group relative m-0 flex list-none flex-col gap-0.5 p-0"
        data-indicator-ready={indicator.ready ? "true" : undefined}
        ref={listRef}
      >
        {indicator.ready ? (
          <li
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute start-0 top-0 z-0 rounded-[var(--radius-md)] bg-muted",
              indicator.animated &&
                "transition-[transform,width,height,opacity] duration-flow ease-out motion-reduce:transition-none",
            )}
            data-slot="sitenav-indicator"
            style={{
              width: `${indicator.width}px`,
              height: `${indicator.height}px`,
              transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
            }}
          />
        ) : null}
        {section.items.map((item) => {
          const active = pathname === item.href;
          const displayLabel = nested ? item.label : translateNavItemLabel(item.label, isZh);
          const className = cn(
            // Geist's rail: 14px items in the secondary ink, a 6px tinted row
            // and full ink for the current page. When the sliding indicator is
            // measured in the browser, individual active rows yield their fill
            // to the gliding pill without losing the SSR fallback class.
            "relative z-10 flex h-8 items-center justify-between gap-2 rounded-[var(--radius-md)] px-3 text-sm no-underline transition-colors duration-micro",
            active
              ? "bg-muted text-foreground group-data-[indicator-ready=true]:bg-transparent"
              : "text-neutral-11 hover:bg-muted/60 hover:text-foreground",
          );
          return (
            <li key={item.href}>
              {item.kind ? (
                <a
                  className={className}
                  href={item.href}
                  {...(item.kind === "external" ? { rel: "noreferrer", target: "_blank" } : {})}
                >
                  <span className="truncate">{displayLabel}</span>
                  <ArrowUpRight aria-hidden className="size-3 shrink-0 text-muted-foreground" />
                </a>
              ) : (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={className}
                  href={item.href}
                  {...(nested
                    ? { onMouseEnter: () => router.prefetch(item.href), prefetch: false }
                    : {})}
                  {...(onNavigate ? { onClick: onNavigate } : {})}
                >
                  <span className="truncate">{displayLabel}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The sections the rail shows for a URL: its group's, or the site map. */
function sectionsFor(sections: NavSection[], pathname: string): NavSection[] {
  const group = groupForPath(pathname);
  return sections.filter((section) => section.group === (group?.id ?? "map"));
}

function Tree({
  sections,
  onNavigate,
}: {
  sections: NavSection[];
  onNavigate?: (() => void) | undefined;
}) {
  const pathname = usePathname();
  return (
    <>
      {sectionsFor(sections, pathname).map((section) => (
        <Section key={section.id} onNavigate={onNavigate} pathname={pathname} section={section} />
      ))}
    </>
  );
}

/** The four groups as header tabs, from `lg` up; narrower screens use the sheet. */
export function TopNav() {
  const pathname = usePathname();
  const active = groupForPath(pathname)?.id;
  const { isZh, t } = useDesignLocale();
  const navRef = React.useRef<HTMLElement | null>(null);
  const indicator = useSlidingIndicator(navRef, 'a[aria-current="page"]', [active, isZh]);

  return (
    <nav
      aria-label={t("Sections", "主导航分区")}
      className="group relative ms-4 hidden items-center gap-0.5 lg:flex"
      data-indicator-ready={indicator.ready ? "true" : undefined}
      ref={navRef}
    >
      {indicator.ready ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute start-0 top-0 z-0 rounded-[var(--radius-md)] bg-muted",
            indicator.animated &&
              "transition-[transform,width,height,opacity] duration-flow ease-out motion-reduce:transition-none",
          )}
          data-slot="topnav-indicator"
          style={{
            width: `${indicator.width}px`,
            height: `${indicator.height}px`,
            transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
          }}
        />
      ) : null}
      {NAV_GROUPS.map((group) => (
        <Link
          aria-current={group.id === active ? "page" : undefined}
          className={cn(
            "relative z-10 inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-[var(--radius-md)] px-3 text-sm no-underline transition-colors duration-micro",
            group.id === active
              ? "bg-muted text-foreground group-data-[indicator-ready=true]:bg-transparent"
              : "text-neutral-11 hover:bg-muted/60 hover:text-foreground",
          )}
          href={group.href}
          key={group.id}
        >
          {translateNavGroup(group.id, group.label, isZh)}
        </Link>
      ))}
    </nav>
  );
}

/** Desktop rail. Sticky: the inventory is what you navigate by. */
export function SiteNav({ sections }: { sections: NavSection[] }) {
  const pathname = usePathname();
  const { t } = useDesignLocale();
  // The home page is the front door, not a place inside one group.
  if (!groupForPath(pathname)) return null;
  return (
    <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 flex-col border-hairline border-e lg:flex">
      <nav
        aria-label={t("Design system", "设计系统目录")}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-8 pb-12"
      >
        <Tree sections={sections} />
      </nav>
    </aside>
  );
}

/** The same tree in a sheet, for viewports too narrow for the rail. */
export function SiteNavSheet({ sections }: { sections: NavSection[] }) {
  const [open, setOpen] = React.useState(false);
  const close = React.useCallback(() => setOpen(false), []);
  const active = groupForPath(usePathname())?.id;
  const { isZh, t } = useDesignLocale();
  return (
    <Sheet onOpenChange={setOpen} open={open}>
      <SheetTrigger asChild>
        <Button
          aria-label={t("Open navigation", "打开导航菜单")}
          className="-ms-1 text-muted-foreground lg:hidden"
          iconSize="sm"
          shape="square"
          variant="ghost"
        >
          <Menu aria-hidden className="size-4" />
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-0 p-0" side="start">
        <SheetTitle className="px-7 pt-6 pb-4 text-sm">{t("Design system", "设计系统")}</SheetTitle>
        <nav aria-label={t("Sections", "主导航分区")} className="grid grid-cols-2 gap-2 px-4 pb-4">
          {NAV_GROUPS.map((group) => (
            <Link
              aria-current={group.id === active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center justify-center rounded-[var(--radius-md)] text-sm no-underline transition-colors duration-micro",
                group.id === active
                  ? "bg-muted text-foreground"
                  : "text-neutral-11 hover:bg-muted hover:text-foreground",
              )}
              href={group.href}
              key={group.id}
              onClick={close}
            >
              {translateNavGroup(group.id, group.label, isZh)}
            </Link>
          ))}
        </nav>
        <nav
          aria-label={t("Design system", "设计系统目录")}
          className="min-h-0 flex-1 overflow-y-auto border-hairline border-t px-4 pt-4 pb-10"
        >
          <Tree onNavigate={close} sections={sections} />
        </nav>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Narrow-screen page bar: where you are. Sticky under the header, which carries
 * the language control on every width.
 */
export function MobilePageBar({ sections }: { sections: NavSection[] }) {
  const pathname = usePathname();
  const { isZh, t } = useDesignLocale();
  const here = React.useMemo(() => {
    const group = groupForPath(pathname);
    if (!group) return null;
    const matchedSection = sectionsFor(sections, pathname).find((section) =>
      section.items.some((entry) => entry.href === pathname),
    );
    const item = matchedSection?.items.find((entry) => entry.href === pathname);
    const rawItemLabel = item?.label ?? "Overview";
    return {
      section: translateNavGroup(group.id, group.label, isZh),
      label: matchedSection?.level === 2 ? rawItemLabel : translateNavItemLabel(rawItemLabel, isZh),
    };
  }, [isZh, pathname, sections]);

  return (
    <div className="sticky top-16 z-20 flex h-12 items-center justify-between gap-3 border-hairline border-b bg-background/80 px-4 backdrop-blur-md md:px-6 lg:hidden">
      <p className="m-0 min-w-0 truncate text-ui">
        {here ? (
          <>
            <span className="text-muted-foreground">{here.section}</span>
            <span aria-hidden className="px-1.5 text-muted-foreground">
              /
            </span>
            <span className="font-medium text-foreground">{here.label}</span>
          </>
        ) : (
          <span className="font-medium text-foreground">{t("Home", "首页")}</span>
        )}
      </p>
    </div>
  );
}
