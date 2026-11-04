// @brand-exempt: design-system documentation copy; it names the product in prose and carries no brand colour or domain literal.
import { brand } from "@nebutra/brand/metadata";
import {
  ArrowRight,
  ArrowUpRight,
  Asterisk,
  Box,
  Code,
  CodeBlock,
  Download,
  GridSquare,
  Layers,
  Layout,
  Robot,
  Sparkles,
  Terminal,
  Window,
} from "@nebutra/icons";
import type * as React from "react";
import { StatusBadge } from "@/components/ecosystem-card";
import { EcosystemTabs, InstallLine, LanguageStrip, ProductScene } from "@/components/home-visuals";
import { changelogs, releaseAnchor } from "@/lib/changelog";
import { ECOSYSTEM_PRODUCTS, ecosystemItem } from "@/lib/ecosystem";
import { localizeEcosystemItem } from "@/lib/i18n/content";
import { fill, rich } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locale";
import { pageMessages, shellMessages } from "@/lib/i18n/messages";
import { REGISTRY_URL, SITE_NAME, STUDIO_URL } from "@/lib/site";
import { measure } from "@/lib/site-stats";
import { aliases, failures, scales, semanticRoles } from "@/lib/tokens";
import { BAND } from "../../(tokens)/tokens/_components/primitives";
import { LocalButtonLink, LocalLink } from "./section";

/**
 * The front door, in the order a visitor decides things: what this is (one
 * line, then a real product that re-skins under the language strip), where the
 * material is (design and develop, side by side), what else there is (each
 * product with a working preview), what it holds to, and the first move for a
 * designer, an engineer or an agent. The numbers at the end are counted when
 * the site is built, never typed.
 *
 * Rendered once per language (`app/page.tsx`, `app/zh/page.tsx`); every word
 * comes from the pages pack, every link through `LocalLink`.
 *
 * The entrance is CSS only: each block starts from `@starting-style` and eases
 * in on the stagger rail. The markup is the same on the server and the client,
 * the content is there without JavaScript, and reduced motion skips it.
 */

const REVEAL =
  "motion-safe:transition-[opacity,translate] motion-safe:duration-cinematic motion-safe:ease-out motion-safe:starting:translate-y-2 motion-safe:starting:opacity-0";

const delay = (step: number): React.CSSProperties => ({
  transitionDelay: `calc(var(--stagger-loose) * ${step})`,
});

const TEXT_LINK =
  "inline-flex items-center gap-1 text-foreground underline decoration-border underline-offset-4 transition-colors duration-micro hover:decoration-foreground";

const H2 = "m-0 text-2xl text-foreground leading-heading tracking-heading sm:text-3xl";

interface Resource {
  href: string;
  label: string;
  body: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  /** The ecosystem entry whose status this resource carries, if it has one. */
  status?: string;
  external?: boolean;
}

function ResourceRow({ resource, locale }: { resource: Resource; locale: Locale }) {
  const status = resource.status ? ecosystemItem(resource.status).status : null;
  const Icon = resource.icon;
  const linkClass =
    "inline-flex items-center gap-1.5 font-medium text-foreground no-underline after:absolute after:inset-0";
  return (
    <li className="group relative flex items-start gap-3.5 py-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border bg-card text-neutral-11 transition-colors duration-micro group-hover:text-foreground">
        <Icon aria-hidden className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          {resource.external ? (
            <a className={linkClass} href={resource.href} rel="noreferrer" target="_blank">
              {resource.label}
            </a>
          ) : (
            <LocalLink className={linkClass} href={resource.href} locale={locale}>
              {resource.label}
            </LocalLink>
          )}
          {status && status !== "live" ? (
            <StatusBadge label={shellMessages(locale).status[status]} status={status} />
          ) : null}
        </span>
        <span className="text-neutral-11 text-sm">{resource.body}</span>
      </div>
      {resource.external ? (
        <ArrowUpRight
          aria-hidden
          className="mt-1 size-4 shrink-0 text-muted-foreground transition-colors duration-micro group-hover:text-foreground"
        />
      ) : (
        <ArrowRight
          aria-hidden
          className="mt-1 size-4 shrink-0 text-muted-foreground transition-[color,translate] duration-micro group-hover:translate-x-0.5 group-hover:text-foreground rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
        />
      )}
    </li>
  );
}

function ResourcePanel({
  title,
  lead,
  hub,
  resources,
  locale,
}: {
  title: string;
  lead: string;
  hub: { href: string; label: string };
  resources: readonly Resource[];
  locale: Locale;
}) {
  return (
    <div className="flex flex-col gap-5 bg-background p-6 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="m-0 text-foreground text-xl tracking-heading">{title}</h3>
        <LocalLink className={`${TEXT_LINK} text-sm`} href={hub.href} locale={locale}>
          {hub.label}
        </LocalLink>
      </div>
      <p className="m-0 max-w-md text-neutral-11 text-sm">{lead}</p>
      <ul className="m-0 flex list-none flex-col divide-y divide-border border-border border-t p-0">
        {resources.map((resource) => (
          <ResourceRow key={resource.href} locale={locale} resource={resource} />
        ))}
      </ul>
    </div>
  );
}

function contrastFailures(): number {
  return failures([
    ...semanticRoles("light"),
    ...scales("light").flatMap((scale) => scale.steps),
    ...aliases("light"),
  ]).length;
}

export function HomeBody({ locale }: { locale: Locale }) {
  const t = pageMessages(locale).home;
  const m = measure();
  const failing = contrastFailures();
  const latest = changelogs().find((entry) => entry.name === "@nebutra/ui")?.releases[0];

  const design: readonly Resource[] = [
    { href: "/tokens", ...t.foundations, icon: Layers },
    { href: "/tokens/export", ...t.tokenExport, icon: Download, status: "token-export" },
    { href: "/palette", ...t.palette, icon: Sparkles, status: "palette" },
    {
      href: "/icons",
      label: t.icons.label,
      body: fill(t.icons.body, { count: m.icons }),
      icon: GridSquare,
      status: "icons",
    },
    {
      href: "/patterns/modality",
      label: t.patterns.label,
      body: fill(t.patterns.body, { count: m.patterns }),
      icon: Layout,
    },
    { href: "/brand", ...t.brand, icon: Asterisk },
  ];

  const develop: readonly Resource[] = [
    { href: "/develop", ...t.gettingStarted, icon: Terminal },
    {
      href: "/components",
      label: t.components.label,
      body: fill(t.components.body, { count: m.catalog }),
      icon: Box,
    },
    { href: "/templates", ...t.templates, icon: Window, status: "templates" },
    { href: "/develop/mcp", ...t.mcp, icon: Robot, status: "mcp" },
    { href: "/changelog", ...t.changelog, icon: CodeBlock },
    { href: REGISTRY_URL, ...t.registry, icon: Code, status: "registry", external: true },
  ];

  const p = t.principles;
  const principles = [
    { ...p.quiet, href: "/tokens/color", proof: t.proof.color },
    {
      title: p.switch.title,
      body: fill(p.switch.body, { live: m.live, dimensions: m.dimensions }),
      href: "/tokens/switchability",
      proof: t.proof.switchability,
    },
    {
      title: p.contrast.title,
      body: failing === 0 ? p.contrast.pass : fill(p.contrast.fail, { count: failing }),
      href: "/accessibility",
      proof: t.proof.accessibility,
    },
    { ...p.motion, href: "/tokens/motion", proof: t.proof.motion },
  ];

  const n = t.numbers;
  const stats: ReadonlyArray<{ value: string; label: string }> = [
    { value: `${m.covered}`, label: fill(n.documented, { total: m.exports }) },
    { value: `${m.catalogStable}`, label: fill(n.stable, { total: m.catalog }) },
    { value: `${m.tokens}`, label: n.tokens },
    { value: `${m.icons}`, label: n.icons },
    { value: `${m.languages}`, label: n.languages },
    { value: `${failing}`, label: n.failing },
  ];

  return (
    <div className="flex flex-col">
      <header className={`${BAND} pt-12 pb-10 lg:pt-20 lg:pb-12`}>
        {latest ? (
          // The reveal sits on a wrapper so the link keeps its own colour transition.
          <div className={REVEAL} style={delay(0)}>
            <LocalLink
              className="inline-flex h-7 items-center gap-2 rounded-[var(--radius-pill)] border border-border bg-background pe-2.5 ps-3 text-muted-foreground text-xs no-underline transition-colors duration-micro hover:border-input hover:text-foreground"
              href={`/changelog#${releaseAnchor("@nebutra/ui", latest.version)}`}
              locale={locale}
            >
              <span className="font-mono text-foreground" dir="ltr">
                @nebutra/ui {latest.version}
              </span>
              <span aria-hidden className="h-3 w-px bg-border" />
              {t.releaseNotes}
              <ArrowRight aria-hidden className="size-3 rtl:-scale-x-100" />
            </LocalLink>
          </div>
        ) : null}
        <h1
          className={`${REVEAL} m-0 mt-6 max-w-4xl text-4xl text-foreground leading-heading tracking-display sm:text-5xl lg:text-6xl`}
          style={delay(1)}
        >
          {fill(t.title, { site: SITE_NAME, brand: brand.name })}
        </h1>
        <p className={`${REVEAL} m-0 mt-5 max-w-2xl text-lg text-neutral-11`} style={delay(2)}>
          {fill(t.lead, { languages: m.languages })}
        </p>
        <div className={`${REVEAL} mt-8 flex flex-wrap gap-3`} style={delay(3)}>
          <LocalButtonLink href="/develop" locale={locale} size="lg">
            {t.getStarted}
          </LocalButtonLink>
          <LocalButtonLink href="/components" locale={locale} size="lg" variant="outline">
            {t.browse}
          </LocalButtonLink>
        </div>
      </header>

      <section
        aria-label={t.scene}
        className={`${BAND} ${REVEAL} flex flex-col gap-5 border-border border-t py-8`}
        style={delay(4)}
      >
        <LanguageStrip />
        <ProductScene />
      </section>

      <section
        aria-labelledby="resources-heading"
        className={`${BAND} flex flex-col gap-6 border-border border-t py-14`}
      >
        <div className="flex flex-col gap-2">
          <h2 className={H2} id="resources-heading">
            {t.resources.title}
          </h2>
          <p className="m-0 max-w-2xl text-neutral-11">{t.resources.lead}</p>
        </div>
        <div className="-mx-4 grid gap-px border-border border-y bg-border md:mx-0 md:overflow-hidden md:rounded-[var(--radius-card)] md:border lg:grid-cols-2">
          <ResourcePanel
            hub={{ href: "/design", label: t.designPanel.hub }}
            lead={t.designPanel.lead}
            locale={locale}
            resources={design}
            title={t.designPanel.title}
          />
          <ResourcePanel
            hub={{ href: "/develop", label: t.developPanel.hub }}
            lead={t.developPanel.lead}
            locale={locale}
            resources={develop}
            title={t.developPanel.title}
          />
        </div>
      </section>

      <section
        aria-labelledby="ecosystem-heading"
        className={`${BAND} flex flex-col gap-6 border-border border-t py-14`}
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="flex flex-col gap-2">
            <h2 className={H2} id="ecosystem-heading">
              {t.ecosystem.title}
            </h2>
            <p className="m-0 max-w-2xl text-neutral-11">
              {fill(t.ecosystem.lead, { count: ECOSYSTEM_PRODUCTS.length })}
            </p>
          </div>
          <LocalLink className={`${TEXT_LINK} text-sm`} href="/ecosystem" locale={locale}>
            {t.ecosystem.all}
          </LocalLink>
        </div>
        <EcosystemTabs
          iconCount={m.icons}
          items={ECOSYSTEM_PRODUCTS.map((id) => localizeEcosystemItem(ecosystemItem(id), locale))}
          label={t.ecosystem.tabs}
        />
      </section>

      <section
        aria-labelledby="principles-heading"
        className={`${BAND} flex flex-col gap-8 border-border border-t py-14`}
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 className={H2} id="principles-heading">
            {p.title}
          </h2>
          <LocalLink className={`${TEXT_LINK} text-sm`} href="/design" locale={locale}>
            {p.all}
          </LocalLink>
        </div>
        <ol className="m-0 grid list-none gap-x-8 gap-y-10 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {principles.map((item, index) => (
            <li className="flex flex-col gap-3 border-border border-t pt-5" key={item.href}>
              <span className="font-mono text-muted-foreground text-xs tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="m-0 text-base text-foreground">{item.title}</h3>
              <p className="m-0 text-neutral-11 text-sm">{item.body}</p>
              <LocalLink
                className={`${TEXT_LINK} mt-auto text-sm`}
                href={item.href}
                locale={locale}
              >
                {item.proof}
              </LocalLink>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="start-heading"
        className={`${BAND} flex flex-col gap-6 border-border border-t py-14`}
      >
        <h2 className={H2} id="start-heading">
          {t.start.title}
        </h2>
        <div className="-mx-4 grid gap-px border-border border-y bg-border md:mx-0 md:overflow-hidden md:rounded-[var(--radius-card)] md:border lg:grid-cols-2">
          <div className="flex flex-col gap-4 bg-background p-6 sm:p-8">
            <p className="m-0 flex items-center gap-2 text-muted-foreground text-sm">
              <Sparkles aria-hidden className="size-4" />
              {t.start.designer}
            </p>
            <h3 className="m-0 text-foreground text-xl tracking-heading">
              {t.start.designerTitle}
            </h3>
            <p className="m-0 max-w-md text-neutral-11 text-sm">{t.start.designerBody}</p>
            <div className="mt-auto flex flex-wrap gap-3 pt-2">
              <LocalButtonLink href="/tokens/export" locale={locale} prefix={<Download />}>
                {t.start.download}
              </LocalButtonLink>
              <LocalButtonLink
                href={STUDIO_URL}
                locale={locale}
                rel="noreferrer"
                suffix={<ArrowUpRight />}
                target="_blank"
                variant="outline"
              >
                {t.start.studio}
              </LocalButtonLink>
            </div>
          </div>
          <div className="flex flex-col gap-4 bg-background p-6 sm:p-8">
            <p className="m-0 flex items-center gap-2 text-muted-foreground text-sm">
              <Terminal aria-hidden className="size-4" />
              {t.start.engineer}
            </p>
            <h3 className="m-0 text-foreground text-xl tracking-heading">
              {t.start.engineerTitle}
            </h3>
            <p className="m-0 max-w-md text-neutral-11 text-sm">{t.start.engineerBody}</p>
            <div className="mt-auto flex flex-col gap-3 pt-2">
              <InstallLine command="pnpm add @nebutra/ui" />
              <LocalLink className={`${TEXT_LINK} text-sm`} href="/develop" locale={locale}>
                {t.start.setup}
              </LocalLink>
            </div>
          </div>
        </div>
        <p className="m-0 flex items-start gap-2 text-neutral-11 text-sm">
          <Robot aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span>
            {rich(t.start.agent, {
              llms: (
                <a className={TEXT_LINK} href="/llms.txt">
                  llms.txt
                </a>
              ),
              mcp: (
                <LocalLink className={TEXT_LINK} href="/develop/mcp" locale={locale}>
                  {t.start.mcpServer}
                </LocalLink>
              ),
              path: (
                <code className="font-mono text-foreground text-xs" dir="ltr">
                  /mcp
                </code>
              ),
            })}
          </span>
        </p>
      </section>

      <section
        aria-labelledby="numbers-heading"
        className={`${BAND} flex flex-col gap-6 border-border border-t py-14`}
      >
        <h2 className={H2} id="numbers-heading">
          {n.title}
        </h2>
        <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 lg:grid-cols-6">
          {stats.map((stat) => (
            <div className="flex flex-col gap-1.5 border-border border-t pt-4" key={stat.label}>
              <dt className="order-2 text-muted-foreground text-xs">{stat.label}</dt>
              <dd className="m-0 text-3xl text-foreground tabular-nums tracking-heading">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="m-0 max-w-2xl text-muted-foreground text-sm">
          {fill(n.note, { readers: m.readers.toLocaleString(locale === "en" ? "en-US" : locale) })}
        </p>
      </section>
    </div>
  );
}
