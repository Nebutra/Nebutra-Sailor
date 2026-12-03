"use client";

import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { MagnifyingGlass, Menu } from "@nebutra/icons";
import { Button } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import type * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { PUBLIC_DOCS_BASE_URL } from "@/lib/docs-links";
import { ROUTES } from "@/nebutra/routes";
import { SiteMenu } from "@/nebutra/shell/site-menu";
import { ThemedLogo, ThemedLogomark } from "@/nebutra/shell/themed-logo";
import { hereOnly, pageAt } from "@/site-map";

/**
 * a16z-style chrome: a thin top bar — the mono mark + subtle menu cue top-left
 * opens the navigation drawer, the wordmark sits centred, restrained desktop
 * quick links and search sit top-right — and a navigation drawer that stays
 * hidden until asked for. Hovering the mark slides the drawer out; leaving it
 * slides it back. A click pins it open for touch screens and keyboards.
 *
 * One bar, one logo position. The bar sits above the drawer, so the mark never
 * moves or disappears; opening the drawer crossfades the centred wordmark into a
 * second one beside the mark, after a fixed gap — the drawer's own top row.
 */
const SiteSearch = dynamic(() => import("./site-search").then((m) => m.SiteSearch), {
  ssr: false,
});

const FADE =
  "motion-safe:transition-[transform,opacity] motion-safe:[transition-duration:var(--duration-reveal)] motion-safe:ease-brand";
/** Hover intent: a pointer crossing the mark on its way elsewhere opens nothing. */
const OPEN_DELAY_MS = 120;
const CLOSE_DELAY_MS = 240;

type QuickLink = {
  key: "sailor" | "studio" | "design" | "docs" | "solutions";
  href: string;
  external?: true;
  site?: "nebutra";
};

const QUICK_LINKS: readonly QuickLink[] = hereOnly([
  { key: "sailor", href: ROUTES.sailor },
  { key: "studio", href: ROUTES.studio },
  { key: "design", href: getBrandOrigin("design"), external: true, site: "nebutra" },
  { key: "docs", href: PUBLIC_DOCS_BASE_URL, external: true },
  { key: "solutions", href: "/solutions" },
]);

function isQuickLinkActive(pathname: string, link: QuickLink): boolean {
  if (link.external) return false;
  if (link.key === "sailor") {
    return (
      pathname === ROUTES.sailor ||
      (pathname.startsWith(`${ROUTES.sailor}/`) && !pathname.startsWith(ROUTES.studio))
    );
  }
  return pathname === link.href || pathname.startsWith(`${link.href}/`);
}

export function SiteHeader({ brandName, mailto }: { brandName: string; mailto: string }) {
  const pathname = usePathname() ?? "";
  const t = useTranslations("siteShell");
  // A full-viewport tool keeps the bar but gives the screen back to the tool.
  const compact = pageAt(pathname)?.chrome === "tool";
  // "hover" closes when the pointer leaves; "pinned" stays until dismissed.
  const wordmark = compact ? 88 : 112;
  const [open, setOpen] = useState<false | "hover" | "pinned">(false);
  const [searching, setSearching] = useState(false);
  const asideRef = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const hoverOpen = () => {
    clear();
    if (open) return;
    timer.current = setTimeout(() => setOpen("hover"), OPEN_DELAY_MS);
  };
  const hoverClose = () => {
    clear();
    if (open !== "hover") return;
    timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  };
  // The bar sits over the drawer's top row, so the pointer crossing the bar on its way
  // down is still inside the drawer's territory: left of the drawer's edge keeps it open.
  const barMove = (event: React.MouseEvent) => {
    if (open !== "hover") return;
    const edge = asideRef.current?.getBoundingClientRect().right ?? 0;
    if (event.clientX <= edge) clear();
    else if (!timer.current) timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  };
  const close = useCallback(() => {
    clear();
    setOpen(false);
  }, [clear]);

  // A destination reached closes the drawer.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the path is the trigger.
  useEffect(() => close(), [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setSearching((s) => !s);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  useEffect(() => clear, [clear]);

  return (
    <>
      <header
        onMouseMove={barMove}
        onMouseLeave={hoverClose}
        className={cn(
          // Opaque, with a hairline: the bar never shows the page sliding under
          // it, and the hero's light starts cleanly below it.
          // The drawer role: the bar is the drawer's top row, so it sits over the drawer (-5) and its scrim (-10).
          "sticky top-0 z-[var(--layer-drawer)] grid shrink-0 grid-cols-[1fr_auto_1fr] items-center border-border/80 border-b bg-background px-3 sm:px-5",
          compact ? "h-12" : "h-16",
        )}
      >
        <div
          className="relative flex items-center justify-self-start"
          onMouseEnter={hoverOpen}
          onMouseLeave={() => !open && clear()}
        >
          <Button
            type="button"
            variant="ghost"
            className="h-10 shrink-0 gap-2 px-2.5 whitespace-nowrap"
            aria-label={open ? t("nav.closeNavigation") : t("nav.openNavigation")}
            aria-expanded={Boolean(open)}
            aria-controls="site-drawer"
            onClick={() => {
              clear();
              setOpen((o) => (o === "pinned" ? false : "pinned"));
            }}
          >
            <ThemedLogomark size={compact ? 20 : 24} />
            <Menu className="size-4 text-muted-foreground" aria-hidden="true" />
          </Button>
          {/* Subtle affordance beside the mark when closed so touch and first-time visitors see it opens the directory. */}
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-y-0 left-full ml-1 hidden items-center whitespace-nowrap text-xs font-medium text-muted-foreground sm:flex",
              FADE,
              open ? "translate-x-1 opacity-0" : "translate-x-0 opacity-100",
            )}
          >
            {t("nav.menu")}
          </span>
          {/* Open: the wordmark beside the mark, out of flow so the bar never reflows, one gap (ml-2) after it, fading in with an 8px slide. */}
          <Link
            href={ROUTES.home}
            aria-label={brandName}
            onClick={close}
            tabIndex={open ? 0 : -1}
            aria-hidden={!open}
            className={cn(
              "absolute inset-y-0 left-full ml-2 flex w-max items-center",
              FADE,
              open ? "translate-x-0 opacity-100" : "pointer-events-none -translate-x-2 opacity-0",
            )}
          >
            <ThemedLogo size={wordmark} />
          </Link>
        </div>

        {/* Closed: centred. Open: fades out in place (no travel) as the one beside the mark fades in. */}
        <Link
          href={ROUTES.home}
          aria-label={brandName}
          onClick={close}
          tabIndex={open ? -1 : 0}
          aria-hidden={Boolean(open)}
          className={cn(
            "flex items-center justify-center",
            FADE,
            open ? "pointer-events-none scale-[0.98] opacity-0" : "scale-100 opacity-100",
          )}
        >
          {/* The official wordmark, reversed for the void — never the name typed in a font. */}
          <ThemedLogo size={wordmark} />
        </Link>

        <div className="flex items-center justify-end gap-2 sm:gap-3">
          {!compact && QUICK_LINKS.length > 0 ? (
            <nav
              aria-label={t("nav.siteNavigation")}
              className={cn(
                "mr-1 hidden items-center gap-5 lg:flex",
                FADE,
                open ? "pointer-events-none opacity-0" : "opacity-100",
              )}
            >
              {QUICK_LINKS.map((item) => {
                const label = t(`nav.quickLinks.${item.key}`);
                const active = isQuickLinkActive(pathname, item);
                const linkClass = cn(
                  "shrink-0 whitespace-nowrap text-sm font-medium transition-colors duration-micro",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                );
                return item.external ? (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {label}
                  </a>
                ) : (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={linkClass}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            shape="square"
            iconSize="md"
            className="size-10 shrink-0"
            aria-label={t("nav.searchSite")}
            onClick={() => setSearching(true)}
          >
            <MagnifyingGlass />
          </Button>
        </div>
      </header>

      {/* The drawer: out of the layout entirely, so pages always get the full width.
          The scrim fades with it (hover included) so the page recedes instead of being cut. */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={close}
        className={cn(
          "fixed inset-0 z-[calc(var(--layer-drawer)-10)] appearance-none border-0 bg-background/60 p-0 backdrop-blur-[2px] motion-safe:transition-opacity motion-safe:[transition-duration:var(--duration-reveal)] motion-safe:ease-brand",
          open ? "opacity-100" : "opacity-0",
          open === "pinned" ? "" : "pointer-events-none",
        )}
      />
      <aside
        ref={asideRef}
        id="site-drawer"
        aria-label={t("nav.siteNavigation")}
        inert={!open}
        onMouseEnter={() => open === "hover" && clear()}
        onMouseLeave={hoverClose}
        className={cn(
          // Under the bar, so the bar is the drawer's top row. pt = bar height.
          // overscroll-contain: scrolling the drawer never scrolls the page behind it (Stripe does the same).
          "fixed inset-y-0 left-0 z-[calc(var(--layer-drawer)-5)] max-w-[100vw] overflow-y-auto overscroll-contain border-r border-border bg-background shadow-ambient-lg",
          compact ? "pt-12" : "pt-16",
          "motion-safe:transition-[transform,box-shadow] motion-safe:[transition-duration:var(--duration-reveal)] motion-safe:ease-brand",
          open ? "translate-x-0" : "-translate-x-full shadow-none",
        )}
      >
        <SiteMenu open={Boolean(open)} pathname={pathname} mailto={mailto} onNavigate={close} />
      </aside>

      <SiteSearch open={searching} onOpenChange={setSearching} />
    </>
  );
}
