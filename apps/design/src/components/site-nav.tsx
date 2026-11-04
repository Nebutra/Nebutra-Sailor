"use client";

/**
 * The persistent index of the whole system.
 *
 * Before this existed the site had five links in a header, so every page was
 * reached from a top-level list and no page told you what else the system
 * contained. The sidebar puts the full inventory — every foundation page and
 * every documented export — on screen at all times, and marks where you are.
 *
 * The site has four groups — Design, Develop, Ecosystem, Resources — and the
 * rail shows the pages of the group the current URL belongs to; the header tabs
 * (`TopNav`) move between groups. The home page has no rail: it is the front
 * door, and the tabs are its navigation.
 *
 * The tree is built on the server from the same registry the pages read and
 * passed down as data. Nothing here is hand-maintained: a component that gains
 * a page appears in this list on the next build.
 *
 * The design-language control is not here: it is the last crumb of the header
 * breadcrumb, on every layout, so the rail starts directly at the inventory.
 *
 * Narrow screens get the same tree in a sheet, opened from the header, with the
 * four groups as tabs above it — the header tabs are hidden at that width.
 *
 * The reading-direction toggle lives here too: the header shows it from `sm`
 * up, and the sheet carries it below that, where the header has no room.
 *
 * The tree arrives in English and is translated here, from the URL, when the
 * page is Chinese (`lib/i18n/nav.ts`). A link to a page with no Chinese
 * version keeps its English URL and carries the English marker.
 */

import { ArrowUpRight, Menu } from "@nebutra/icons";
import {
  Button,
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";
import { EnglishMark } from "@/components/site-english";
import { LocaleRow } from "@/components/site-locale";
import { DIR_STORAGE_KEY } from "@/lib/boot-script";
import { localizePath } from "@/lib/i18n/locale";
import { localizeSections } from "@/lib/i18n/nav";
import { useShellMessages, useSiteLocale } from "@/lib/i18n/use-site-locale";
import { activeHref } from "@/lib/nav-active";
import { groupForPath, NAV_GROUPS, type NavGroupId } from "@/lib/nav-groups";

export interface NavItem {
  href: string;
  label: string;
  /** Words that find it in the palette without being its name. */
  keywords?: string;
  /** Not a page of this app: a plain file (llms.txt) or another site. */
  kind?: "file" | "external";
  /** A page with no version in the language being read; set by `localizeSections`. */
  english?: boolean;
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
  /** Every page in it is English-only, so the heading carries the marker once. */
  english?: boolean;
  items: NavItem[];
}

function Section({
  section,
  pathname,
  current,
  onNavigate,
}: {
  section: NavSection;
  pathname: string;
  /** The rail item that stands for this page, from `activeHref`. */
  current: string | undefined;
  onNavigate?: (() => void) | undefined;
}) {
  const m = useShellMessages();
  const nested = section.level === 2;
  return (
    <div className={cn("flex flex-col", nested ? "pt-5" : "pt-8 first:pt-0")}>
      <div className="flex h-8 items-center justify-between gap-2 px-3">
        <span className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "truncate font-medium",
              nested ? "text-muted-foreground text-xs" : "text-foreground text-sm",
            )}
          >
            {section.label}
          </span>
          {section.english ? <EnglishMark label={m.english.group} /> : null}
        </span>
        {section.meta ? (
          <span className="text-muted-foreground text-xs tabular-nums">{section.meta}</span>
        ) : null}
      </div>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        {section.items.map((item) => {
          const active = current === item.href;
          const className = cn(
            // Geist's rail: 14px items in the secondary ink (not the
            // tertiary grey — a whole column of 45% grey is what made the
            // old rail read washed out), a 6px tinted row and full ink
            // for the current page. Colour only: weight would reflow it.
            "flex h-8 items-center justify-between gap-2 rounded-[var(--radius-md)] px-3 text-sm no-underline transition-colors duration-micro",
            active
              ? "bg-muted text-foreground"
              : "text-neutral-11 hover:bg-muted hover:text-foreground",
          );
          return (
            <li key={item.href}>
              {item.kind ? (
                // Not routed by the app, so a plain anchor: a Link would
                // prefetch it as a page.
                <a
                  className={className}
                  href={item.href}
                  rel={item.kind === "external" ? "noreferrer" : undefined}
                  target={item.kind === "external" ? "_blank" : undefined}
                >
                  <span className="truncate">{item.label}</span>
                  <ArrowUpRight aria-hidden className="size-3 shrink-0 text-muted-foreground" />
                </a>
              ) : (
                <Link
                  // "page" only on the page itself; on a detail page its parent
                  // entry is the current location, not the current page.
                  aria-current={active ? (pathname === item.href ? "page" : "true") : undefined}
                  className={className}
                  href={item.href}
                  hrefLang={item.english || section.english ? "en" : undefined}
                  {...(onNavigate ? { onClick: onNavigate } : {})}
                >
                  <span className="truncate">{item.label}</span>
                  {item.english ? <EnglishMark label={m.english.link} /> : null}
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
  const locale = useSiteLocale();
  const local = React.useMemo(() => localizeSections(sections, locale), [sections, locale]);
  const shown = sectionsFor(local, pathname);
  const current = activeHref(
    shown.flatMap((section) => section.items.filter((item) => !item.kind)),
    pathname,
  );
  return (
    <>
      {shown.map((section) => (
        <Section
          current={current}
          key={section.id}
          onNavigate={onNavigate}
          pathname={pathname}
          section={section}
        />
      ))}
    </>
  );
}

// ─── Reading direction ──────────────────────────────────────────────────────

type Direction = "ltr" | "rtl";

function subscribeDirection(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });
  return () => observer.disconnect();
}

const readDirection = (): Direction =>
  document.documentElement.getAttribute("dir") === "rtl" ? "rtl" : "ltr";

const serverDirection = (): Direction => "ltr";

/**
 * The document's reading direction and the way to change it. `<html dir>` is
 * the state — the boot script sets it before paint from storage, so the store
 * only observes it; the server and the hydration pass read left-to-right.
 */
export function useDocumentDirection(): [Direction, (next: Direction) => void] {
  const direction = React.useSyncExternalStore(subscribeDirection, readDirection, serverDirection);
  const set = React.useCallback((next: Direction) => {
    const root = document.documentElement;
    if (next === "rtl") root.setAttribute("dir", "rtl");
    else root.removeAttribute("dir");
    try {
      if (next === "rtl") localStorage.setItem(DIR_STORAGE_KEY, "rtl");
      else localStorage.removeItem(DIR_STORAGE_KEY);
    } catch {
      /* private mode: the choice lasts for this page only */
    }
  }, []);
  return [direction, set];
}

/**
 * Left-to-right or right-to-left, for the whole site. Every page is built on
 * logical properties, so this is how a reader checks a component mirrors
 * properly; it does not translate anything. A toggle button: pressed is RTL.
 */
export function DirectionToggle({ className }: { className?: string }) {
  const m = useShellMessages();
  const [direction, setDirection] = useDocumentDirection();
  const rtl = direction === "rtl";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          aria-label={m.rtlLayout}
          aria-pressed={rtl}
          className={cn(
            "h-8 px-2 font-mono text-xs tracking-normal",
            rtl ? "bg-muted text-foreground" : "text-muted-foreground",
            className,
          )}
          onClick={() => setDirection(rtl ? "ltr" : "rtl")}
          size="sm"
          variant="ghost"
        >
          {/* Names the direction in effect, so the control reads as a state. */}
          {rtl ? "RTL" : "LTR"}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{rtl ? m.toLtr : m.toRtl}</TooltipContent>
    </Tooltip>
  );
}

/** The four groups in the language being read: label, URL and whether that URL is English. */
function useGroupLinks() {
  const locale = useSiteLocale();
  const m = useShellMessages();
  return NAV_GROUPS.map((group) => {
    const href = localizePath(group.href, locale);
    return {
      id: group.id,
      label: m.groups[group.id],
      href,
      // Only a translated site has English pages to mark.
      english: locale !== "en" && href === group.href,
    };
  });
}

/** The four groups as header tabs, from `lg` up; narrower screens use the sheet. */
export function TopNav() {
  const m = useShellMessages();
  const groups = useGroupLinks();
  const active = groupForPath(usePathname())?.id;
  return (
    <nav aria-label={m.sections} className="ms-4 hidden items-center gap-0.5 lg:flex">
      {groups.map((group) => (
        <Link
          aria-current={group.id === active ? "page" : undefined}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-sm no-underline transition-colors duration-micro",
            group.id === active
              ? "bg-muted text-foreground"
              : "text-neutral-11 hover:bg-muted hover:text-foreground",
          )}
          href={group.href}
          hrefLang={group.english ? "en" : undefined}
          key={group.id}
        >
          {group.label}
          {group.english ? <EnglishMark label={m.english.link} /> : null}
        </Link>
      ))}
    </nav>
  );
}

/** Desktop rail. Sticky: the inventory is what you navigate by. */
export function SiteNav({ sections }: { sections: NavSection[] }) {
  const m = useShellMessages();
  const pathname = usePathname();
  // The home page is the front door, not a place inside one group.
  if (!groupForPath(pathname)) return null;
  return (
    <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 flex-col border-hairline border-e lg:flex">
      <nav
        aria-label={m.designSystem}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-8 pb-12"
      >
        <Tree sections={sections} />
      </nav>
    </aside>
  );
}

/** The same tree in a sheet, for viewports too narrow for the rail. */
export function SiteNavSheet({ sections }: { sections: NavSection[] }) {
  const m = useShellMessages();
  const groups = useGroupLinks();
  const [open, setOpen] = React.useState(false);
  const close = React.useCallback(() => setOpen(false), []);
  const active = groupForPath(usePathname())?.id;
  return (
    <Sheet onOpenChange={setOpen} open={open}>
      <SheetTrigger asChild>
        <Button
          aria-label={m.openNavigation}
          className="-ms-1 text-muted-foreground lg:hidden"
          iconSize="sm"
          shape="square"
          variant="ghost"
        >
          <Menu aria-hidden className="size-4" />
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-0 p-0" side="start">
        <SheetTitle className="px-7 pt-6 pb-4 text-sm">{m.designSystem}</SheetTitle>
        <nav aria-label={m.sections} className="grid grid-cols-2 gap-2 px-4 pb-4">
          {groups.map((group) => (
            <Link
              aria-current={group.id === active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center justify-center gap-1.5 rounded-[var(--radius-md)] text-sm no-underline transition-colors duration-micro",
                group.id === active
                  ? "bg-muted text-foreground"
                  : "text-neutral-11 hover:bg-muted hover:text-foreground",
              )}
              href={group.href}
              hrefLang={group.english ? "en" : undefined}
              key={group.id}
              onClick={close}
            >
              {group.label}
              {group.english ? <EnglishMark label={m.english.link} /> : null}
            </Link>
          ))}
        </nav>
        <nav
          aria-label={m.designSystem}
          className="min-h-0 flex-1 overflow-y-auto border-hairline border-t px-4 pt-4 pb-10"
        >
          <Tree onNavigate={close} sections={sections} />
        </nav>
        {/* From `sm` up the header carries both controls. */}
        <div className="flex flex-col gap-3 border-hairline border-t px-7 py-3 sm:hidden">
          <LocaleRow onNavigate={close} />
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground text-sm">{m.readingDirection}</span>
            <DirectionToggle />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Narrow-screen page bar: where you are. Sticky under the header, which carries
 * the language control on every width.
 */
export function MobilePageBar({ sections }: { sections: NavSection[] }) {
  const m = useShellMessages();
  const locale = useSiteLocale();
  const pathname = usePathname();
  const here = React.useMemo(() => {
    const group = groupForPath(pathname);
    if (!group) return null;
    const items = sectionsFor(localizeSections(sections, locale), pathname)
      .flatMap((section) => section.items)
      .filter((entry) => !entry.kind);
    const current = activeHref(items, pathname);
    const item = items.find((entry) => entry.href === current);
    return { section: m.groups[group.id], label: item?.label ?? m.overview };
  }, [pathname, sections, locale, m]);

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
          <span className="font-medium text-foreground">{m.home}</span>
        )}
      </p>
    </div>
  );
}
