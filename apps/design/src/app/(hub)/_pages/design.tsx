// @brand-exempt: design-system documentation copy; it names the product in prose and carries no brand colour or domain literal.
import { brand } from "@nebutra/brand/metadata";
import { ArrowUpRight } from "@nebutra/icons";
import { EcosystemCard } from "@/components/ecosystem-card";
import { ecosystemItem } from "@/lib/ecosystem";
import { localizeEcosystemItem, patternBlurb } from "@/lib/i18n/content";
import { fill } from "@/lib/i18n/format";
import { type Locale, localizePath } from "@/lib/i18n/locale";
import { pageMessages, shellMessages } from "@/lib/i18n/messages";
import { ZH_NAV_LABELS } from "@/lib/i18n/nav";
import { PATTERNS } from "@/lib/pattern-data";
import { LANDING_ORIGIN, SITE_ORIGIN } from "@/lib/site";
import { measure } from "@/lib/site-stats";
import { aliases, failures, scales, semanticRoles } from "@/lib/tokens";
import { PageHeader, sectionId } from "../../(tokens)/tokens/_components/primitives";
import { EnglishGroupMark, HubSection, LocalLink } from "./section";

const LINK_CELL =
  "group relative flex flex-col gap-1.5 bg-background p-5 transition-colors duration-micro has-[a]:hover:bg-card";
const CELL_TITLE =
  "inline-flex items-center gap-1.5 font-medium text-base text-foreground no-underline after:absolute after:inset-0";
/**
 * For a list whose count does not fill its last row: left and top rules on the
 * grid, right and bottom on each cell, so the gap is clean space and not the
 * grey of a `gap-px` grid showing through.
 */
const OPEN_GRID =
  "m-0 grid list-none border-border border-s border-t p-0 sm:grid-cols-2 lg:grid-cols-3 [&>*]:border-border [&>*]:border-b [&>*]:border-e";

/** The foundation pages, by the key of their one-line summary in the pages pack. */
const FOUNDATIONS = [
  { href: "/tokens/color", label: "Color", key: "color" },
  { href: "/tokens/type", label: "Type", key: "type" },
  { href: "/tokens/shape", label: "Shape", key: "shape" },
  { href: "/tokens/elevation", label: "Elevation", key: "elevation" },
  { href: "/tokens/motion", label: "Motion", key: "motion" },
  { href: "/tokens/layers", label: "Layers", key: "layers" },
  { href: "/tokens/switchability", label: "Switchability", key: "switchability" },
  { href: "/tokens/traps", label: "Traps", key: "traps" },
] as const;

/** The ecosystem pieces a designer works a look out with. */
const TOOLS = [
  "studio",
  "palette",
  "token-export",
  "motion-lab",
  "icons",
  "figma",
  "code-connect",
] as const;

/** Count of colour pairings below their contrast bar, measured in light mode. */
function contrastFailures(): number {
  return failures([
    ...semanticRoles("light"),
    ...scales("light").flatMap((scale) => scale.steps),
    ...aliases("light"),
  ]).length;
}

/** A navigation label in `locale`: the rail's own translation, so the two never disagree. */
function navLabel(label: string, locale: Locale): string {
  return locale === "en" ? label : (ZH_NAV_LABELS[label] ?? label);
}

/**
 * The design hub. Rendered once per language (`(hub)/design/page.tsx`,
 * `zh/design/page.tsx`); the anchors are the English headings' slugs in both.
 */
export function DesignBody({ locale }: { locale: Locale }) {
  const t = pageMessages(locale).design;
  const en = pageMessages("en").design;
  const proof = pageMessages(locale).home.proof;
  const status = shellMessages(locale).status;
  const m = measure();
  const failing = contrastFailures();
  const p = t.principles;
  const tools = TOOLS.map((id) => localizeEcosystemItem(ecosystemItem(id), locale));
  const patternHref = (slug: string) => `/patterns/${slug}`;

  const principles = [
    { ...p.quiet, href: "/tokens/color", proof: proof.color },
    {
      title: p.switch.title,
      body: fill(p.switch.body, { live: m.live, dimensions: m.dimensions }),
      href: "/tokens/switchability",
      proof: proof.switchability,
    },
    {
      title: p.contrast.title,
      body: failing === 0 ? p.contrast.pass : fill(p.contrast.fail, { count: failing }),
      href: "/accessibility",
      proof: proof.accessibility,
    },
    { ...p.motion, href: "/tokens/motion", proof: proof.motion },
  ];

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow={localizePath("/design", locale)} title={t.title}>
        <p>{fill(t.lead, { brand: brand.name })}</p>
      </PageHeader>

      <HubSection id={sectionId(en.principles.title)} title={p.title}>
        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
          {principles.map((item) => (
            <div className={LINK_CELL} key={item.href}>
              <h3 className="m-0 font-sans text-base text-foreground">{item.title}</h3>
              <p className="m-0 text-neutral-11 text-sm">{item.body}</p>
              <LocalLink
                className={`${CELL_TITLE} mt-2 text-muted-foreground text-sm`}
                href={item.href}
                locale={locale}
              >
                {item.proof}
              </LocalLink>
            </div>
          ))}
        </div>
      </HubSection>

      <HubSection
        id={sectionId(en.foundations.title)}
        note={
          <p>
            {t.foundations.note}
            <EnglishGroupMark hrefs={FOUNDATIONS.map((item) => item.href)} locale={locale} />
          </p>
        }
        title={t.foundations.title}
      >
        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {FOUNDATIONS.map((item) => (
            <div className={LINK_CELL} key={item.href}>
              <LocalLink className={CELL_TITLE} href={item.href} locale={locale} mark={false}>
                {navLabel(item.label, locale)}
              </LocalLink>
              <p className="m-0 text-neutral-11 text-sm">{t.foundations[item.key]}</p>
            </div>
          ))}
        </div>
      </HubSection>

      <HubSection
        id={sectionId(en.patterns.title)}
        note={
          <p>
            {fill(t.patterns.note, { count: PATTERNS.length })}
            <EnglishGroupMark
              hrefs={PATTERNS.map((pattern) => patternHref(pattern.slug))}
              locale={locale}
            />
          </p>
        }
        title={t.patterns.title}
      >
        <ul className={OPEN_GRID}>
          {PATTERNS.map((pattern) => {
            const blurb = patternBlurb(pattern, locale);
            return (
              <li className={LINK_CELL} key={pattern.slug}>
                <LocalLink
                  className={CELL_TITLE}
                  href={patternHref(pattern.slug)}
                  locale={locale}
                  mark={false}
                >
                  {navLabel(pattern.title, locale)}
                </LocalLink>
                <p
                  className="m-0 line-clamp-3 text-neutral-11 text-sm"
                  lang={blurb.english ? "en" : undefined}
                >
                  {blurb.text}
                </p>
              </li>
            );
          })}
        </ul>
      </HubSection>

      <HubSection
        id={sectionId(en.tools.title)}
        note={
          <p>
            {t.tools.note}
            <EnglishGroupMark
              hrefs={tools.map((item) => (item.external ? undefined : item.href))}
              locale={locale}
            />
          </p>
        }
        title={t.tools.title}
      >
        <div className={OPEN_GRID}>
          {tools.map((item) => (
            <EcosystemCard item={item} key={item.id} statusLabel={status[item.status]} />
          ))}
        </div>
      </HubSection>

      <HubSection
        id={sectionId(en.resources.title)}
        note={<p>{t.resources.note}</p>}
        title={t.resources.title}
      >
        <ul className={OPEN_GRID}>
          <li className={LINK_CELL}>
            <LocalLink className={CELL_TITLE} href="/brand" locale={locale}>
              {navLabel("Brand", locale)}
            </LocalLink>
            <p className="m-0 text-neutral-11 text-sm">{t.resources.brand}</p>
          </li>
          <li className={LINK_CELL}>
            <LocalLink className={CELL_TITLE} href="/copywriting" locale={locale}>
              {navLabel("Copywriting", locale)}
            </LocalLink>
            <p className="m-0 text-neutral-11 text-sm">{t.resources.copywriting}</p>
          </li>
          <li className={LINK_CELL}>
            <a className={CELL_TITLE} href={`${SITE_ORIGIN}/llms.txt`}>
              llms.txt
              <ArrowUpRight aria-hidden className="size-3.5 text-muted-foreground" />
            </a>
            <p className="m-0 text-neutral-11 text-sm">{t.resources.llms}</p>
          </li>
          <li className={LINK_CELL}>
            <a className={CELL_TITLE} href={LANDING_ORIGIN} rel="noreferrer" target="_blank">
              {brand.name}
              <ArrowUpRight aria-hidden className="size-3.5 text-muted-foreground" />
            </a>
            <p className="m-0 text-neutral-11 text-sm">{t.resources.landing}</p>
          </li>
        </ul>
      </HubSection>
    </div>
  );
}
