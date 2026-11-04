import { ArrowLeft } from "@nebutra/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CodeSample } from "@/components/code-sample";
import { CommandLine } from "@/components/command-line";
import { PageActions } from "@/components/page-actions";
import { findRepoFile } from "@/lib/mcp/repo";
import { editUrl, templateMarkdownPath } from "@/lib/page-actions";
import { entryHref } from "@/lib/showcase";
import { SITE_NAME, SITE_ORIGIN } from "@/lib/site";
import { workspacePackage } from "@/lib/site-stats";
import {
  TEMPLATES,
  templateBySlug,
  templateCategory,
  templateFiles,
  templateUsage,
} from "@/lib/templates";
import { templateEditFiles, templateWriteLabel } from "@/lib/templates-markdown";
import {
  registryItemUrl,
  registryWrites,
  SYSTEM_VERSION,
  shadcnAddCommands,
  systemReleased,
  templateNextSteps,
} from "@/lib/templates-registry";
import TEMPLATE_SOURCES from "@/lib/templates-source.generated.json";
import { TemplateCode } from "../_components/template-code";
import { TemplateInstall } from "../_components/template-install";
import { TemplateViewer } from "../_components/template-viewer";

// Only the templates in the model exist; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return TEMPLATES.map((template) => ({ slug: template.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const template = templateBySlug(slug);
  if (!template) return {};
  return {
    title: `${template.title} template — ${SITE_NAME}`,
    description: template.blurb,
  };
}

const SOURCES: Readonly<Record<string, string>> = TEMPLATE_SOURCES;

/** How many of a template's routes the page names before it says how many more there are. */
const ROUTES_SHOWN = 4;

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const template = templateBySlug(slug);
  if (!template) notFound();

  const category = templateCategory(template.category);
  const files = templateFiles(template).map((name) => ({ name, code: SOURCES[name] ?? "" }));
  const usage = templateUsage(template);
  const fileList = templateFiles(template).join(" and ");
  const commands = shadcnAddCommands(registryItemUrl(SITE_ORIGIN, template.slug));
  const writes = registryWrites(template).map((write) => ({
    target: write.target,
    label: templateWriteLabel(write),
  }));
  const overwritesHome = writes.some((write) => write.target === "app/page.tsx");
  const current = workspacePackage("packages/design/ui").version;
  const next = templateNextSteps(SOURCES[template.file] ?? "");
  const editFiles = templateEditFiles(template, (path) => findRepoFile(path) !== null).map(
    (file) => ({ ...file, href: editUrl(file.path) }),
  );

  return (
    <div className="flex flex-col gap-12 pb-12">
      <header className="flex flex-col gap-4 pt-10">
        <Link
          className="inline-flex w-fit items-center gap-1.5 text-muted-foreground text-sm underline-offset-4 hover:text-foreground hover:underline"
          href={`/templates#${template.category}`}
        >
          <ArrowLeft aria-hidden="true" className="rtl:-scale-x-100" size={14} />
          Templates · {category?.title}
        </Link>
        {/* The title and the page's actions share a row, as PageHeader lays them out. */}
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
          <h1 className="text-4xl text-foreground tracking-display [font-weight:var(--font-weight-heading,600)]">
            {template.title}
          </h1>
          <div className="flex items-center gap-2 pt-1">
            <PageActions
              editFiles={editFiles}
              markdownPath={templateMarkdownPath(template.slug)}
              pagePath={`/templates/${template.slug}`}
            />
          </div>
        </div>
        <p className="max-w-2xl text-lg text-neutral-11">{template.blurb}</p>
      </header>

      <Section id="preview" title="Preview">
        <TemplateViewer slug={template.slug} title={template.title} variants={template.variants} />
      </Section>

      <Section
        id="code"
        lead={
          template.frame === "app"
            ? "The page, and the app frame it is shown in. Both import only the system and React."
            : "One file. It imports only the system and React."
        }
        title="Code"
      >
        <TemplateCode files={files} />
      </Section>

      <Section
        id="use"
        lead="One command writes the template into a Next.js App Router project, with the packages and styles it needs."
        title="Use it"
      >
        <TemplateInstall commands={commands} writes={writes} />
        <p className="m-0 max-w-3xl text-neutral-11 text-sm">
          Run it in a project that has a <code className="font-mono text-ui">components.json</code>{" "}
          (<code className="font-mono text-ui">npx shadcn@latest init</code> makes one). Files go
          under <code className="font-mono text-ui">src/</code> when the project has one. It also
          installs the <code className="font-mono text-ui">@nebutra</code> packages the files import
          and adds the system's stylesheet imports to the CSS file{" "}
          <code className="font-mono text-ui">components.json</code> names.
          {overwritesHome ? (
            <>
              {" "}
              A new app already has <code className="font-mono text-ui">app/page.tsx</code>; the CLI
              asks before it replaces it.
            </>
          ) : null}
        </p>
        {systemReleased(current) ? null : (
          <p className="m-0 max-w-3xl rounded-lg border border-hairline bg-muted/40 px-4 py-3 text-neutral-11 text-sm">
            The templates are written against{" "}
            <code className="font-mono text-ui">
              @nebutra/ui {SYSTEM_VERSION.split(".").slice(0, 2).join(".")}
            </code>
            , the next release. Until it is on npm the command stops at the install step: the
            current release, {current}, lacks APIs the pages use, such as{" "}
            <code className="font-mono text-ui">SettingsSection</code> and{" "}
            <code className="font-mono text-ui">MetricStrip</code>. In this repository they build
            against the workspace packages today.
          </p>
        )}

        <h3 className="m-0 mt-4 text-base text-foreground">Or by hand</h3>
        <ol className="m-0 flex max-w-3xl list-none flex-col gap-6 p-0">
          <Step n={1} title="Install the packages">
            <CommandLine command="pnpm add @nebutra/ui @nebutra/icons" />
          </Step>
          <Step n={2} title="Import the styles once, at the root">
            <CodeSample caption="app/globals.css" code={'@import "@nebutra/ui/styles.css";'} />
            <p className="m-0 text-neutral-11 text-sm">
              It brings Tailwind with it, so it takes the place of{" "}
              <code className="font-mono text-ui">@import "tailwindcss"</code>. Keep one, or every
              utility is emitted twice.
            </p>
          </Step>
          <Step n={3} title="Copy the source">
            <p className="m-0 text-neutral-11 text-sm">
              Put <code className="font-mono text-ui">{fileList}</code> in{" "}
              <code className="font-mono text-ui">src/templates/</code>. They import nothing from
              this site, so they compile as they are.
            </p>
          </Step>
          <Step n={4} title="Mount it at a route">
            <CodeSample caption={usage.file} code={usage.code} />
          </Step>
        </ol>

        <h3 className="m-0 mt-4 text-base text-foreground">Then</h3>
        <p className="m-0 max-w-3xl text-neutral-11 text-sm">
          {next.routes.length > 0 ? (
            <>
              Links are plain <code className="font-mono text-ui">{"<a href>"}</code> to the kit's
              routes (
              {next.routes.slice(0, ROUTES_SHOWN).map((route, i) => (
                <span key={route}>
                  {i > 0 ? ", " : null}
                  <code className="font-mono text-ui">{route}</code>
                </span>
              ))}
              {next.routes.length > ROUTES_SHOWN
                ? ` and ${next.routes.length - ROUTES_SHOWN} more`
                : null}
              ); swap them for your router's links.{" "}
            </>
          ) : null}
          {template.frame === "app" ? (
            <>
              The frame's sidebar links with plain{" "}
              <code className="font-mono text-ui">{"<a href>"}</code> and its search navigates with{" "}
              <code className="font-mono text-ui">window.location.assign</code>.{" "}
            </>
          ) : null}
          {next.fixtures
            ? "The data is fixture data in the file's constants; replace it with your queries."
            : null}
        </p>
      </Section>

      <Section
        id="built-from"
        lead="Every component the page imports, each linked to its own page."
        title="Built from"
      >
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {template.uses.map((use) => {
            const href = entryHref(use.id);
            const chip =
              "inline-flex h-7 items-center rounded-[var(--radius-sm)] border border-hairline bg-card px-2.5 font-mono text-foreground text-xs";
            return (
              <li key={`${use.id}-${use.name}`}>
                {href ? (
                  <Link
                    className={`${chip} transition-colors duration-micro hover:border-border hover:bg-muted/60`}
                    href={href}
                  >
                    {use.name}
                  </Link>
                ) : (
                  <span className={chip}>{use.name}</span>
                )}
              </li>
            );
          })}
        </ul>
      </Section>
    </div>
  );
}

function Section({
  id,
  title,
  lead,
  children,
}: {
  id: string;
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="flex scroll-mt-24 flex-col gap-4" id={id}>
      <div className="flex max-w-2xl flex-col gap-1">
        <h2 className="text-foreground text-lg" id={`${id}-title`}>
          {title}
        </h2>
        {lead ? <p className="m-0 text-neutral-11 text-sm">{lead}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center rounded-full border border-hairline bg-card font-mono text-muted-foreground text-xs tabular-nums"
      >
        {n}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h4 className="m-0 text-foreground text-sm leading-6">{title}</h4>
        {children}
      </div>
    </li>
  );
}
