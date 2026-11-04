// @brand-exempt: design-system documentation copy; it names the product in prose and carries no brand colour or domain literal.
import { brand } from "@nebutra/brand/metadata";
import { CATALOG, CATALOG_CATEGORIES, type CatalogCategory } from "@nebutra/ui/catalog";
import { Badge, Button } from "@nebutra/ui/primitives";
import { CodeSample } from "@/components/code-sample";
import { CommandLine } from "@/components/command-line";
import { EnglishMark } from "@/components/site-english";
import { COMPONENTS, GROUPS } from "@/lib/components/registry";
import { ZH_CATEGORY_TITLES } from "@/lib/i18n/content";
import { fill, rich } from "@/lib/i18n/format";
import { type Locale, linksToEnglish, localizePath } from "@/lib/i18n/locale";
import { pageMessages, shellMessages } from "@/lib/i18n/messages";
import { ZH_NAV_LABELS, ZH_SECTION_LABELS } from "@/lib/i18n/nav";
import { STUDIO_URL } from "@/lib/site";
import { workspacePackage } from "@/lib/site-stats";
import {
  Note,
  PageHeader,
  sectionId,
  Table,
  Td,
  Th,
  Tr,
} from "../../(tokens)/tokens/_components/primitives";
import { HubSection, joinList, LocalLink } from "./section";

/**
 * The layers are an editorial grouping of the catalog's own categories. The
 * categories, their entries and the import path of each entry come from the
 * catalog; only the grouping and the advice are written here (in the pages
 * pack, under `develop.layers`).
 */
const LAYERS: ReadonlyArray<{
  key: "core" | "patterns" | "expressive";
  categories: readonly CatalogCategory[];
}> = [
  {
    key: "core",
    categories: [
      "actions",
      "forms",
      "overlays",
      "navigation",
      "data-display",
      "feedback",
      "layout",
    ],
  },
  { key: "patterns", categories: ["charts", "ai"] },
  { key: "expressive", categories: ["marketing", "media", "effects", "text-motion"] },
];

function layerRows(locale: Locale) {
  return LAYERS.map((layer) => {
    const entries = CATALOG.filter((entry) => layer.categories.includes(entry.category));
    const titles = CATALOG_CATEGORIES.filter((category) =>
      layer.categories.includes(category.id),
    ).map((category) => (locale === "en" ? category.title : ZH_CATEGORY_TITLES[category.id]));
    return {
      ...layer,
      count: entries.length,
      stable: entries.filter((entry) => entry.status === "stable").length,
      imports: [...new Set(entries.map((entry) => entry.import))],
      titles,
    };
  });
}

const PACKAGES = [
  { dir: "packages/design/ui", key: "ui" },
  { dir: "packages/design/tokens", key: "tokens" },
  { dir: "packages/design/icons", key: "icons" },
  { dir: "packages/design/theme", key: "theme" },
  { dir: "packages/design/brand", key: "brand" },
  { dir: "packages/ops/create-sailor", key: "createSailor" },
] as const;

const NEXT = [
  { href: "/components", label: "Components", key: "components" },
  { href: "/templates", label: "Templates", key: "templates" },
  { href: "/develop/mcp", label: "MCP server", key: "mcp" },
  { href: "/showcase", label: "Showcase", key: "showcase" },
  { href: "/adoption", label: "Adoption", key: "adoption" },
  { href: "/changelog", label: "Changelog", key: "changelog" },
] as const;

/** The usage sample, with the two words a reader sees on screen in their language. */
function usage(deploy: string, ready: string): string {
  return `import { Badge, Button } from "@nebutra/ui/primitives";

export function Release() {
  return (
    <div className="flex items-center gap-2">
      <Button>${deploy}</Button>
      <Badge variant="secondary">${ready}</Badge>
    </div>
  );
}`;
}

const INLINE_LINK =
  "text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground";

/**
 * Getting started. Rendered once per language (`(hub)/develop/page.tsx`,
 * `zh/develop/page.tsx`); the anchors are the English headings' slugs in both.
 * Code stays code: package names, paths and commands are the same in every
 * language, and only the two words the sample puts on screen are translated.
 */
export function DevelopBody({ locale }: { locale: Locale }) {
  const t = pageMessages(locale).develop;
  const en = pageMessages("en").develop;
  const shell = shellMessages(locale);
  const layers = layerRows(locale);
  const packages = PACKAGES.map((entry) => ({ ...entry, ...workspacePackage(entry.dir) }));
  const groups = GROUPS.map((group) =>
    locale === "en" ? group.label.toLowerCase() : (ZH_SECTION_LABELS[group.id] ?? group.label),
  );

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow={localizePath("/develop", locale)} title={t.title}>
        <p>{t.lead}</p>
      </PageHeader>

      <HubSection
        id={sectionId(en.install.title)}
        note={
          <p>
            {rich(t.install.note, {
              path: <code className="font-mono text-ui">@nebutra/tokens/styles.css</code>,
            })}
          </p>
        }
        title={t.install.title}
      >
        <div className="flex max-w-2xl flex-col gap-4">
          <CommandLine command="pnpm add @nebutra/ui" />
          <CodeSample caption="app/globals.css" code={'@import "@nebutra/ui/styles.css";'} />
        </div>
      </HubSection>

      <HubSection
        id={sectionId(en.use.title)}
        note={
          <p>
            {rich(t.use.note, { path: <code className="font-mono text-ui">/primitives</code> })}
          </p>
        }
        title={t.use.title}
      >
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <CodeSample caption="release.tsx" code={usage(t.use.deploy, t.use.ready)} />
          <div className="flex min-h-32 flex-col items-start justify-center gap-3 rounded-lg border border-border bg-card p-6">
            <p className="m-0 text-muted-foreground text-xs">{t.use.rendered}</p>
            <div className="flex items-center gap-2">
              <Button>{t.use.deploy}</Button>
              <Badge variant="secondary">{t.use.ready}</Badge>
            </div>
          </div>
        </div>
      </HubSection>

      <HubSection
        id={sectionId(en.look.title)}
        note={
          <p>
            {rich(t.look.note, {
              studio: (
                <a className={INLINE_LINK} href={STUDIO_URL} rel="noreferrer" target="_blank">
                  Sailor Studio
                </a>
              ),
            })}
          </p>
        }
        title={t.look.title}
      >
        <div className="max-w-2xl">
          <CommandLine command="npx create-sailor@latest my-app --preset linear" />
        </div>
      </HubSection>

      <HubSection
        id={sectionId(en.layers.title)}
        note={
          <p>
            {rich(t.layers.note, {
              stable: (
                <strong className="font-medium text-foreground">{t.layers.stableWord}</strong>
              ),
            })}
          </p>
        }
        title={t.layers.title}
      >
        <Table>
          <thead>
            <tr>
              <Th className="text-start">{t.layers.layer}</Th>
              <Th className="text-start">{t.layers.importFrom}</Th>
              <Th className="text-start">{t.layers.components}</Th>
              <Th className="text-start">{t.layers.use}</Th>
              <Th className="text-start">{t.layers.avoid}</Th>
            </tr>
          </thead>
          <tbody>
            {layers.map((layer, index) => {
              const copy = t.layers[layer.key];
              return (
                <Tr index={index} key={layer.key}>
                  <Td className="align-top">
                    <span className="font-medium text-foreground">{copy.name}</span>
                    <span className="mt-1 block text-muted-foreground text-xs">
                      {joinList(layer.titles, locale)}
                    </span>
                  </Td>
                  <Td className="align-top">
                    {layer.imports.map((path) => (
                      <code className="block font-mono text-ui" key={path}>
                        {path}
                      </code>
                    ))}
                  </Td>
                  <Td className="align-top tabular-nums">
                    {layer.count}
                    <span className="block whitespace-nowrap text-muted-foreground text-xs">
                      {fill(t.layers.stableCount, { count: layer.stable })}
                    </span>
                  </Td>
                  <Td className="align-top text-neutral-11">{copy.use}</Td>
                  <Td className="align-top text-neutral-11">{copy.avoid}</Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </HubSection>

      <HubSection
        id={sectionId(en.packages.title)}
        note={
          <p>
            {fill(t.packages.note, { count: COMPONENTS.length, groups: joinList(groups, locale) })}
          </p>
        }
        title={t.packages.title}
      >
        <Table>
          <thead>
            <tr>
              <Th className="text-start">{t.packages.package}</Th>
              <Th className="text-start">{t.packages.version}</Th>
              <Th className="text-start">{t.packages.role}</Th>
            </tr>
          </thead>
          <tbody>
            {packages.map((entry, index) => (
              <Tr index={index} key={entry.name}>
                <Td>
                  <code className="font-mono text-foreground text-ui">{entry.name}</code>
                </Td>
                <Td className="text-muted-foreground tabular-nums">{entry.version}</Td>
                <Td className="text-neutral-11">{t.packages[entry.key]}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </HubSection>

      <HubSection id={sectionId(en.next.title)} title={t.next.title}>
        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
          {NEXT.map((item) => (
            <LocalLink
              className="flex flex-col gap-1 bg-background p-5 no-underline transition-colors duration-micro hover:bg-card"
              href={item.href}
              key={item.href}
              locale={locale}
              mark={false}
            >
              <span className="inline-flex items-center gap-1.5 font-medium text-base text-foreground">
                {locale === "en" ? item.label : (ZH_NAV_LABELS[item.label] ?? item.label)}
                {linksToEnglish(item.href, locale) ? (
                  <EnglishMark label={shell.english.link} />
                ) : null}
              </span>
              <span className="text-neutral-11 text-sm">
                {fill(t.next[item.key], { brand: brand.name })}
              </span>
            </LocalLink>
          ))}
        </div>
        <div className="mt-6">
          <Note>{fill(t.next.note, { brand: brand.name })}</Note>
        </div>
      </HubSection>
    </div>
  );
}
