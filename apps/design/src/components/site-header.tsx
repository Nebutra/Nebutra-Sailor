"use client";

/**
 * Identity and scope on the left, search and the way out on the right.
 *
 * The left is a breadcrumb in the shape of Vercel's dashboard scope switcher:
 * "[mark] Design / Factory ⌄". The design language is the scope every page is
 * rendered in, so it is named where a scope is named, and the last crumb is the
 * one that switches it. The four section tabs follow it from `lg` up. It used to be nine pills here, then a boxed field at
 * the top of the sidebar; as a crumb it is one control, in one place, on every
 * width — narrow screens drop the wordmark, not the switcher.
 *
 * The site-language control (EN / 中文) sits beside the direction toggle: both
 * change how the page reads rather than how it looks. Every string here comes
 * from the shell pack for the page's language.
 */

import { BrandMark, WordmarkEnSVG } from "@nebutra/brand";
import { brand } from "@nebutra/brand/metadata";
import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { ArrowUpRight, LogoGithub } from "@nebutra/icons";
import { useTheme } from "@nebutra/tokens";
import { Button, ThemeToggle } from "@nebutra/ui/primitives";
import Link from "next/link";
import type { ReactNode } from "react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LocaleSwitcher } from "@/components/site-locale";
import { DirectionToggle, TopNav } from "@/components/site-nav";
import { fill } from "@/lib/i18n/format";
import { localizePath } from "@/lib/i18n/locale";
import { useShellMessages, useSiteLocale } from "@/lib/i18n/use-site-locale";
import { SITE_NAME } from "@/lib/site";
import { useMounted } from "@/lib/use-mounted";

/** The first stop for a keyboard: straight past the header and rail to the article. */
export function SkipLink() {
  const m = useShellMessages();
  return (
    <a
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[var(--layer-skip-link)] focus:rounded-[var(--radius-md)] focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground focus:text-sm"
      href="#content"
    >
      {m.skipToContent}
    </a>
  );
}

export function SiteHeader({ search, menu }: { search: ReactNode; menu: ReactNode }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const locale = useSiteLocale();
  const m = useShellMessages();

  return (
    // Geist's bar: 64px with a hairline under it. The left is a breadcrumb in
    // the shape of Vercel's dashboard scope ("team / project ⌄"), the right is
    // search and the way out.
    <header className="sticky top-0 z-30 border-hairline border-b bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="flex h-16 items-center gap-4 px-4 md:px-6">
        {/* Vercel's scope breadcrumb: mark, product, then the scope the page is
            shown in — "Design / Factory" — with the last crumb the one
            that switches. */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {menu}
          <Link
            aria-label={fill(m.homeLink, { site: SITE_NAME })}
            className="flex shrink-0 items-center gap-2.5 rounded-[var(--radius-sm)] text-foreground no-underline"
            href={localizePath("/", locale)}
          >
            <BrandMark size={22} />
            <WordmarkEnSVG
              aria-hidden
              className="hidden h-[13px] w-auto text-foreground sm:block"
            />
            {/* Italic serif, light: it reads as a title set after the mark rather than a third sans label. Fraunces is the same family the registry ships upright. It is a name, so it stays English (and keeps its Latin tracking) on a Chinese page. */}
            <span
              className="hidden font-wordmark font-light text-lg text-muted-foreground italic leading-none tracking-tight sm:inline"
              lang="en"
            >
              Design
            </span>
          </Link>
          <span aria-hidden className="select-none px-1 text-lg text-neutral-6 sm:px-2">
            /
          </span>
          <LanguageSwitcher shortcut />
          <TopNav />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* One mount: the palette owns the Cmd+K listener, so rendering it twice opened two dialogs. Its own classes switch between icon and field at `lg`. */}
          <div className="lg:w-52 xl:w-60 2xl:w-72">{search}</div>

          <nav aria-label={m.elsewhere} className="flex items-center gap-1">
            <a
              className="hidden items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-muted-foreground text-sm no-underline transition-colors duration-micro hover:text-foreground 2xl:inline-flex"
              href={getBrandOrigin("landing")}
            >
              {brand.domains.landing}
              <ArrowUpRight aria-hidden className="size-3" />
            </a>
            <Button
              aria-label="GitHub"
              asChild
              iconSize="md"
              shape="square"
              variant="ghost"
              className="hidden text-muted-foreground xl:inline-flex"
            >
              <a href={brand.social.github} rel="noreferrer" target="_blank">
                <LogoGithub aria-hidden className="size-4" />
              </a>
            </Button>
            {/* Below `sm` the header has no room; the navigation sheet carries it. */}
            <LocaleSwitcher className="hidden sm:inline-flex" />
            <DirectionToggle className="hidden sm:inline-flex" />
            {/* The stored theme is only known in the browser; a same-size
                placeholder holds the slot until then so nothing shifts. */}
            {mounted ? (
              <ThemeToggle
                className="text-muted-foreground"
                onValueChange={(value) => setTheme(value)}
                size="sm"
                value={resolvedTheme}
              />
            ) : (
              <span aria-hidden className="inline-block size-8" />
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
