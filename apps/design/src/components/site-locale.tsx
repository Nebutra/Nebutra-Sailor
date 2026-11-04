"use client";

/**
 * The site's language: English, or Simplified Chinese under `/zh`.
 *
 * Not the design-language switcher (`language-switcher.tsx`), which re-skins
 * the page and translates nothing. This one changes the words, and it does it
 * by going to another URL: the Chinese twin of the page when there is one,
 * otherwise the Chinese home page, and the same in reverse. Nothing is stored;
 * the URL is the state, so a shared link opens in the language it was copied in.
 *
 * Each language is named in itself (English, 简体中文), and a language the
 * page is not available in says so in that language, since its reader is the
 * one who needs to know.
 */

import { Check, Globe } from "@nebutra/icons";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";
import { fill } from "@/lib/i18n/format";
import {
  counterpart,
  isTranslated,
  LOCALES,
  type LocaleMeta,
  localeFromPath,
} from "@/lib/i18n/locale";
import { shellMessages } from "@/lib/i18n/messages";
import { useSiteLocale } from "@/lib/i18n/use-site-locale";

interface LocaleLink extends LocaleMeta {
  href: string;
  current: boolean;
  /** This page has no version in that language; the link goes to its home page. */
  missing: boolean;
}

function useLocaleLinks(): { links: LocaleLink[]; current: LocaleLink } {
  const pathname = usePathname() ?? "/";
  const here = localeFromPath(pathname);
  const translated = isTranslated(pathname);
  const links = LOCALES.map((meta) => ({
    ...meta,
    href: counterpart(pathname, meta.id),
    current: meta.id === here,
    missing: meta.id !== here && !translated,
  }));
  const current = links.find((link) => link.current) ?? (links[0] as LocaleLink);
  return { links, current };
}

/** Header control, from `sm` up: the language in effect, and a menu of the others. */
export function LocaleSwitcher({ className }: { className?: string }) {
  const { links, current } = useLocaleLinks();
  const m = shellMessages(current.id);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={fill(m.locale.trigger, { name: current.name })}
          className={cn(
            "h-8 gap-1.5 px-2 text-muted-foreground text-xs tracking-normal",
            className,
          )}
          size="sm"
          variant="ghost"
        >
          <Globe aria-hidden className="size-3.5" />
          <span lang={current.id}>{current.short}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64" sideOffset={8}>
        <DropdownMenuLabel className="px-2 py-1.5">{m.locale.menu}</DropdownMenuLabel>
        {links.map((link) => (
          <DropdownMenuItem
            className="min-h-9 items-start gap-3 py-2"
            key={link.id}
            render={
              <Link
                aria-current={link.current ? "page" : undefined}
                href={link.href}
                hrefLang={link.id}
                lang={link.id}
              />
            }
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-foreground text-ui">{link.name}</span>
              {link.missing ? (
                <span className="text-muted-foreground text-xs">
                  {shellMessages(link.id).locale.untranslated}
                </span>
              ) : null}
            </span>
            {link.current ? <Check aria-hidden className="mt-0.5 size-4 shrink-0" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The same choice as a row in the navigation sheet, below `sm`. */
export function LocaleRow({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  const { links, current } = useLocaleLinks();
  const m = shellMessages(current.id);
  const missing = links.find((link) => link.missing);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground text-sm">{m.locale.row}</span>
        <nav aria-label={m.locale.menu} className="flex items-center gap-1">
          {links.map((link) => (
            <Link
              aria-current={link.current ? "page" : undefined}
              className={cn(
                "inline-flex h-8 items-center rounded-[var(--radius-md)] px-2.5 text-sm no-underline transition-colors duration-micro",
                link.current
                  ? "bg-muted text-foreground"
                  : "text-neutral-11 hover:bg-muted hover:text-foreground",
              )}
              href={link.href}
              hrefLang={link.id}
              key={link.id}
              lang={link.id}
              {...(onNavigate ? { onClick: onNavigate } : {})}
            >
              {link.short}
            </Link>
          ))}
        </nav>
      </div>
      {missing ? (
        <p className="m-0 text-muted-foreground text-xs" lang={missing.id}>
          {shellMessages(missing.id).locale.untranslated}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The framed column every page sits in, in the page's language.
 *
 * The root layout renders `<html lang="en">` for every page so that none has to
 * read a header and turn dynamic. The boot script corrects `<html lang>` before
 * the first paint; this puts the right `lang` on the content in the server HTML
 * too, for a reader without scripts, and keeps `<html lang>` right when the
 * router moves between languages without a reload.
 */
export function LocaleFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const locale = useSiteLocale();
  React.useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return (
    <div className={className} lang={locale}>
      {children}
    </div>
  );
}
