import { brand } from "@nebutra/brand/metadata";
import { EXPORT_MODE_CHOICES, exportFileName } from "@nebutra/design-sync/serialize/formats";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CommandLine } from "@/components/command-line";
import { StatusBadge } from "@/components/ecosystem-card";
import { ECOSYSTEM } from "@/lib/ecosystem";
import { Note, PageHeader, Section } from "../../../(tokens)/tokens/_components/primitives";
import {
  EXPORT_BASE_PATH,
  EXPORT_LANGUAGES,
} from "../../../(tokens)/tokens/export/_lib/export-model";
import { ImportPreview } from "./_components/import-preview";

export const metadata: Metadata = {
  title: "Figma plugin",
  description:
    "A Figma plugin, in the repo as a labs app, that imports a design language as Figma Variables from this site's token export, and updates them in place when you run it again.",
};

/** The name the manifest gives the plugin (apps/figma-plugin/scripts/manifest.mjs). */
const PLUGIN_NAME = `${brand.name} Variables`;
const ENTRY = ECOSYSTEM.find((item) => item.id === "figma-plugin");
const BUILD = "pnpm turbo run build --filter @nebutra/figma-plugin";
const LIVE_TEST = "pnpm --filter @nebutra/figma-plugin test:live";

const prose =
  "text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground";

/** Inline code, left-to-right; a path breaks only when it cannot fit a line. */
function Code({ children }: { children: ReactNode }) {
  return (
    <code className="break-words font-mono text-foreground text-ui" dir="ltr">
      {children}
    </code>
  );
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-border border-t py-3 first:border-t-0 sm:grid-cols-[10rem_1fr] sm:gap-6">
      <dt className="font-medium text-foreground text-sm">{term}</dt>
      <dd className="m-0 text-neutral-11 text-sm">{children}</dd>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 border-border border-t py-5 first:border-t-0 first:pt-0">
      <span
        aria-hidden
        className="grid size-7 place-items-center rounded-full border border-border font-mono text-muted-foreground text-xs tabular-nums"
      >
        {n}
      </span>
      <div className="flex min-w-0 flex-col gap-3">
        <p className="m-0 pt-0.5 font-medium text-foreground text-sm">{title}</p>
        <div className="flex min-w-0 flex-col gap-3 text-neutral-11 text-sm [&_p]:m-0">
          {children}
        </div>
      </div>
    </li>
  );
}

export default function FigmaPluginPage() {
  const languages = EXPORT_LANGUAGES.map(({ id, name }) => ({ id, name }));
  const files: Record<string, string> = {};
  for (const language of EXPORT_LANGUAGES)
    for (const mode of EXPORT_MODE_CHOICES)
      files[`${language.id}:${mode}`] = exportFileName(language.id, "figma", mode);

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/develop/figma" title="Figma plugin">
        <p>
          A Figma plugin that turns a design language into Figma Variables: the same tokens this
          site renders, with the same names in code. Run it again after the tokens change and it
          updates the variables it made instead of adding a second set.
        </p>
        <p>
          It lives in the repo as a labs app. You build it and load it into Figma yourself; it is
          not on the Figma Community, and it has not yet been run inside Figma.
        </p>
      </PageHeader>

      <Section
        note={
          <p>
            What an import of the language in the site header would create. The preview reads the
            file the plugin reads, from the same URL, and counts it the way the plugin window does.
          </p>
        }
        title="Preview an import"
      >
        <ImportPreview basePath={EXPORT_BASE_PATH} files={files} languages={languages} />
      </Section>

      <Section
        note={
          <p>
            One way, from this site into a Figma file. The plugin reads one export file, compares it
            with what the file already holds, shows the difference, and writes only that.
          </p>
        }
        title="What it does"
      >
        <dl className="m-0 max-w-3xl">
          {ENTRY ? (
            <Fact term="Status">
              <span className="flex flex-wrap items-center gap-2">
                <StatusBadge status={ENTRY.status} />
                <span>{ENTRY.basis}</span>
              </span>
            </Fact>
          ) : null}
          <Fact term="Collections">
            Two. Base has one mode, Value, for tokens that are the same in light and dark. Theme has
            Light and Dark, or only the mode you import.
          </Fact>
          <Fact term="Variables">
            Each gets its name, type, a value for every mode, its scopes, a description and code
            syntax for the web, all from the file. The code syntax is ready to paste: a colour
            stored as channels reads <Code>hsl(var(--primary))</Code>.
          </Fact>
          <Fact term="Aliases">
            Written after every variable exists, each target before the variables that point at it,
            so a reference to a later variable never fails.
          </Fact>
          <Fact term="Running again">
            The plugin marks the collections and variables it creates and finds them by that mark,
            not by name. A second run updates them in place and reports each variable as created,
            updated, unchanged or skipped. The same file twice writes nothing the second time.
          </Fact>
          <Fact term="Deleting">
            Never. A variable the file no longer has is reported as stale and left where it is.
          </Fact>
          <Fact term="Your variables">
            A collection the plugin did not create is not written to, even one named Theme. A name
            another variable already has is skipped and named in the report.
          </Fact>
          <Fact term="Another language">
            Importing a second language updates the same two collections, and the plugin says so
            before you import.
          </Fact>
          <Fact term="Limits">
            The Plugin API cannot change a variable's type or move it to the other collection, so
            those variables are skipped with what to do instead. If your Figma plan refuses a second
            mode, nothing is changed and the plugin asks you to import Light or Dark alone.
          </Fact>
        </dl>
      </Section>

      <Section
        note={
          <p>
            The plugin is not published, so it runs as a development plugin in the Figma desktop
            app. You need a clone of the repo with its dependencies installed.
          </p>
        }
        title="Install from the repo"
      >
        <ol className="m-0 flex max-w-3xl list-none flex-col p-0">
          <Step n={1} title="Build it">
            <p>
              From the repo root. This writes <Code>code.js</Code>, <Code>ui.html</Code> and{" "}
              <Code>manifest.json</Code> to <Code>apps/figma-plugin/dist</Code>.
            </p>
            <div dir="ltr">
              <CommandLine command={BUILD} />
            </div>
          </Step>
          <Step n={2} title="Import the manifest">
            <p>
              In the Figma desktop app, open Plugins, then Development, then Import plugin from
              manifest, and pick <Code>apps/figma-plugin/dist/manifest.json</Code>.
            </p>
          </Step>
          <Step n={3} title="Run it">
            <p>
              Open {PLUGIN_NAME} from Plugins, then Development. Choose where the export comes from,
              a language and the modes. The window shows what the file holds and what the import
              would change, then imports when you ask it to.
            </p>
            <dl className="m-0">
              <Fact term="Design site">
                This site's <Code>{EXPORT_BASE_PATH}</Code>. The deployed site does not serve it
                yet, so use one of the other two for now.
              </Fact>
              <Fact term="Local dev">
                The design site running locally on port 3109, started with{" "}
                <Code>pnpm --filter @nebutra/design dev</Code>. In Figma for the browser, Chrome may
                ask before the plugin reads localhost; that path is unchecked.
              </Fact>
              <Fact term="File">
                A <Code>.figma.json</Code> file downloaded from{" "}
                <Link className={prose} href="/tokens/export">
                  Tokens, Export
                </Link>
                .
              </Fact>
            </dl>
          </Step>
        </ol>
      </Section>

      <Section
        note={
          <p>
            The plugin works against what it was tested on. These are the parts that do not exist
            yet, or have not been checked.
          </p>
        }
        title="What is not done"
      >
        <dl className="m-0 max-w-3xl">
          <Fact term="Figma library">
            There is no Figma library file to subscribe to. The variables land in the file you run
            the plugin in, and each file imports its own.
          </Fact>
          <Fact term="Figma Community">
            Not listed. The manifest carries a development id, and publishing needs one Figma
            assigns.
          </Fact>
          <Fact term="Code Connect">
            Not started. Dev Mode shows each variable's code syntax, but no component is mapped to
            its code.
          </Fact>
          <Fact term="Run in Figma">
            <div className="flex flex-col gap-3">
              <p className="m-0">
                Not yet. Its tests run against a strict stand-in for the Figma Variables API. A
                second suite takes every Figma file this site serves, imports each into the
                stand-in, reads it back, runs it again with no writes, and switches between every
                pair of languages. It needs the design site running locally on port 3109. Undo after
                an import follows the Plugin API documentation and is unchecked too.
              </p>
              <div dir="ltr">
                <CommandLine command={LIVE_TEST} />
              </div>
            </div>
          </Fact>
          <Fact term="Back to code">
            One way only. Exporting Figma variables back to DTCG JSON is not built.
          </Fact>
        </dl>
        <div className="mt-6">
          <Note>
            Labs. The source and its tests are in <Code>apps/figma-plugin</Code>, and its README
            lists the same limits. The export format it reads is described on{" "}
            <Link className={prose} href="/tokens/export">
              Tokens, Export
            </Link>
            .
          </Note>
        </div>
      </Section>
    </div>
  );
}
