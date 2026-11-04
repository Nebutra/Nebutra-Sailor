"use client";

import { BrandMark } from "@nebutra/brand";
import { brand } from "@nebutra/brand/metadata";
import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { ArrowUpRight } from "@nebutra/icons";
import Link from "next/link";
import { EnglishMark } from "@/components/site-english";
import { fill, rich } from "@/lib/i18n/format";
import { isTranslated, localizePath } from "@/lib/i18n/locale";
import type { ShellMessages } from "@/lib/i18n/messages";
import { useShellMessages, useSiteLocale } from "@/lib/i18n/use-site-locale";
import { NAV_GROUPS, type NavGroupId } from "@/lib/nav-groups";
import { LANDING_ORIGIN, SITE_NAME, STUDIO_URL } from "@/lib/site";

/**
 * A site map under every page, one column per top-level group.
 *
 * Hand-picked rather than dumped from the rail: the rail lists ninety
 * components, and a footer that does too is not a map. Each column starts at
 * its group's hub, which is the same route the header tab goes to. The way back
 * to the rest of the company's site sits in the last column.
 *
 * A page appears once, in the column of the group that owns its URL (the rule
 * `groupForPath` applies), even when the rail lists it in two places.
 *
 * A client component only to read the page's language from its URL; on a
 * Chinese page the labels are Chinese and an English-only page is marked.
 */
interface FooterLink {
  /** A key in the shell pack's `footer`, or a name that is never translated. */
  label: keyof ShellMessages["footer"] | { name: string };
  href: string;
  /** A plain anchor: another site, or a file the app does not route. */
  plain?: "external" | "file";
}

const COLUMNS: Record<NavGroupId, readonly FooterLink[]> = {
  design: [
    { label: "principles", href: "/design" },
    { label: "color", href: "/tokens/color" },
    { label: "type", href: "/tokens/type" },
    { label: "motion", href: "/tokens/motion" },
    { label: "tokenExport", href: "/tokens/export" },
    { label: "accessibility", href: "/accessibility" },
    { label: "copywriting", href: "/copywriting" },
  ],
  develop: [
    { label: "gettingStarted", href: "/develop" },
    { label: "components", href: "/components" },
    { label: "mcpServer", href: "/develop/mcp" },
    { label: "showcase", href: "/showcase" },
    { label: "patterns", href: "/patterns/modality" },
    { label: "adoption", href: "/adoption" },
    { label: "changelog", href: "/changelog" },
  ],
  ecosystem: [
    { label: "overview", href: "/ecosystem" },
    { label: "proTemplates", href: "/templates" },
    { label: "palette", href: "/palette" },
    { label: "motionLab", href: "/motion-lab" },
    { label: "iconBox", href: "/icons" },
    { label: "studio", href: STUDIO_URL, plain: "external" },
  ],
  resources: [
    { label: "brand", href: "/brand" },
    { label: { name: "llms.txt" }, href: "/llms.txt", plain: "file" },
    { label: "github", href: brand.social.github, plain: "external" },
    { label: { name: brand.domains.landing }, href: LANDING_ORIGIN, plain: "external" },
    { label: "docs", href: `${LANDING_ORIGIN}/docs`, plain: "external" },
    { label: "status", href: getBrandOrigin("status"), plain: "external" },
  ],
};

const LINK =
  "inline-flex items-center gap-1 text-muted-foreground no-underline transition-colors duration-micro hover:text-foreground";

export function SiteFooter() {
  const locale = useSiteLocale();
  const m = useShellMessages();
  const translated = locale !== "en";

  return (
    <footer className="border-hairline border-t">
      <nav
        aria-label={m.siteMap}
        className="grid grid-cols-2 gap-x-6 gap-y-10 px-4 py-10 text-sm md:px-8 lg:grid-cols-4 lg:px-12"
      >
        {NAV_GROUPS.map((group) => {
          const links = COLUMNS[group.id];
          const english = (link: FooterLink) =>
            translated && !link.plain && !isTranslated(link.href);
          const pages = links.filter((link) => !link.plain);
          // A column of English pages is marked once, on its heading.
          const allEnglish = pages.length > 0 && pages.every(english);
          return (
            <div className="flex min-w-0 flex-col gap-3" key={group.id}>
              <p className="m-0 flex items-center gap-2 font-medium text-foreground">
                {m.groups[group.id]}
                {allEnglish ? <EnglishMark label={m.english.group} /> : null}
              </p>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {links.map((link) => {
                  const label =
                    typeof link.label === "string" ? m.footer[link.label] : link.label.name;
                  return (
                    <li key={link.href}>
                      {link.plain ? (
                        <a
                          className={LINK}
                          href={link.href}
                          rel={link.plain === "external" ? "noreferrer" : undefined}
                          target={link.plain === "external" ? "_blank" : undefined}
                        >
                          {label}
                          {link.plain === "external" ? (
                            <ArrowUpRight aria-hidden className="size-3" />
                          ) : null}
                        </a>
                      ) : (
                        <Link
                          className={LINK}
                          href={localizePath(link.href, locale)}
                          hrefLang={english(link) ? "en" : undefined}
                        >
                          {label}
                          {english(link) && !allEnglish ? (
                            <EnglishMark className="ms-1" label={m.english.link} />
                          ) : null}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-hairline border-t px-4 py-5 text-muted-foreground text-xs md:px-8 lg:px-12">
        <span className="flex items-center gap-2.5">
          <BrandMark size={16} />
          <span>{fill(m.footerLine, { site: SITE_NAME })}</span>
        </span>
        {translated ? (
          <span className="flex items-center gap-1.5">
            {rich(m.english.legend, { mark: <EnglishMark /> })}
          </span>
        ) : null}
      </div>
    </footer>
  );
}
