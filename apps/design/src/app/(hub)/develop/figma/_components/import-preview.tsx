"use client";

/**
 * What importing the header's design language would create in Figma.
 *
 * Reads the file the plugin reads, from the same URL, and counts it the way
 * the plugin's own preview does. The language follows the site header; the
 * modes are picked here, as in the plugin window.
 */

import { useDesignLanguage } from "@nebutra/theme/language-switcher";
import { AnimateIn } from "@nebutra/ui/components";
import { Button } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { Segmented } from "@/components/segmented";
import { Table, Td, Th, Tr } from "../../../../(tokens)/tokens/_components/primitives";
import { type FigmaPreview, figmaPreview, type PreviewCollection } from "../_lib/figma-preview";

export type PreviewMode = "both" | "light" | "dark";

const MODE_LABEL: Record<PreviewMode, string> = {
  both: "Light and dark",
  light: "Light",
  dark: "Dark",
};
const MODE_OPTIONS = Object.values(MODE_LABEL);
const modeOf = (label: string) =>
  (Object.keys(MODE_LABEL) as PreviewMode[]).find((mode) => MODE_LABEL[mode] === label) ?? "both";

type FileResult = { text: string; error: null } | { text: null; error: string };

/** Each file, fetched once per URL. The exports are static. */
const requests = new Map<string, Promise<FileResult>>();

function request(url: string): Promise<FileResult> {
  let pending = requests.get(url);
  if (!pending) {
    pending = fetch(url)
      .then(async (response): Promise<FileResult> => {
        if (!response.ok) return { text: null, error: `The server answered ${response.status}.` };
        return { text: await response.text(), error: null };
      })
      .catch(
        (error: unknown): FileResult => ({
          text: null,
          error: error instanceof Error ? error.message : "The file could not be loaded.",
        }),
      );
    requests.set(url, pending);
  }
  return pending;
}

/**
 * The file at `url`, read with use() over a deferred URL, as the token
 * exporter does: the last preview stays on screen until the next file has
 * arrived, and nothing is fetched before the browser has the page.
 */
function useFile(url: string) {
  const shown = React.useDeferredValue(url, "");
  const result = shown === "" ? null : React.use(request(shown));
  return {
    text: result?.text ?? null,
    error: result?.error ?? null,
    fresh: result !== null && shown === url,
  };
}

function Code({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <code className={cn("font-mono text-ui", className)} dir="ltr">
      {children}
    </code>
  );
}

function CollectionCard({ collection }: { collection: PreviewCollection }) {
  const id = `figma-collection-${collection.id}`;
  const counts: [string, number][] = [
    ["Color", collection.byType.COLOR],
    ["Number", collection.byType.FLOAT],
    ["String", collection.byType.STRING],
    ["Aliases", collection.aliases],
    ["Hidden", collection.hidden],
  ];
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="m-0 text-base text-foreground" id={id}>
          {collection.name}
        </h3>
        <p className="m-0 text-muted-foreground text-xs">
          {collection.modes.length === 1 ? "Mode" : "Modes"}: {collection.modes.join(", ")}
        </p>
      </div>
      <p className="m-0 flex items-baseline gap-2">
        <span className="text-3xl text-foreground tabular-nums leading-heading">
          {collection.total}
        </span>
        <span className="text-muted-foreground text-sm">variables</span>
      </p>
      <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
        {counts.map(([term, value]) => (
          <div
            className="flex items-baseline justify-between gap-3 border-border border-t pt-2"
            key={term}
          >
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="m-0 text-foreground tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Preview({ preview }: { preview: FigmaPreview }) {
  const [showAll, setShowAll] = React.useState(false);
  const tableId = React.useId();
  const rows = showAll ? preview.rows : preview.sample;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <div className="grid gap-4 md:grid-cols-2">
          {preview.collections.map((collection) => (
            <CollectionCard collection={collection} key={collection.id} />
          ))}
        </div>
        <p className="m-0 max-w-3xl text-muted-foreground text-sm">
          Hidden variables have no scopes, so Figma leaves them out of its pickers. Other variables
          can still point at them.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="m-0 text-base text-foreground">Variables</h3>
          <Button
            aria-controls={tableId}
            aria-expanded={showAll}
            onClick={() => setShowAll((value) => !value)}
            size="sm"
            variant="outline"
          >
            {showAll ? "Show one per group" : `Show all ${preview.total}`}
          </Button>
        </div>
        <p className="m-0 max-w-3xl text-muted-foreground text-sm">
          {showAll
            ? `All ${preview.total}, in file order.`
            : `The first variable of each of the ${preview.groups} groups, in file order. Figma groups variables by the slashes in their names.`}
        </p>
        <div id={tableId}>
          <Table>
            <thead>
              <tr>
                <Th className="text-start">Figma name</Th>
                <Th className="w-28 text-start">Type</Th>
                <Th className="text-start">Scopes</Th>
                <Th className="text-start">Code syntax</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <Tr index={index} key={row.id}>
                  <Td className="align-top">
                    <Code className="text-foreground">{row.name}</Code>
                    <span className="mt-1 block text-muted-foreground text-xs">
                      {row.collection}
                      {row.alias ? ", alias" : null}
                    </span>
                  </Td>
                  <Td className="align-top">
                    <Code className="text-muted-foreground">{row.type}</Code>
                  </Td>
                  <Td className="align-top">
                    {row.scopes.length ? (
                      <span className="flex flex-wrap gap-x-2 gap-y-0.5" dir="ltr">
                        {row.scopes.map((scope) => (
                          <code className="font-mono text-muted-foreground text-xs" key={scope}>
                            {scope}
                          </code>
                        ))}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-xs">Hidden</span>
                    )}
                  </Td>
                  <Td className="align-top">
                    <Code className="whitespace-nowrap text-foreground">{row.codeSyntax}</Code>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="m-0 text-base text-foreground">Skipped</h3>
        <p className="m-0 max-w-3xl text-muted-foreground text-sm">
          {preview.skippedTotal === 0
            ? "Every token in this file has a Figma variable type."
            : `${preview.skippedTotal} tokens have no Figma variable type. The file lists them with the reason, and the plugin shows the same list before it imports.`}
        </p>
        {preview.skipped.length ? (
          <ul className="m-0 flex max-w-4xl list-none flex-col p-0">
            {preview.skipped.map((group) => (
              <li className="border-border border-t py-3 first:border-t-0" key={group.reason}>
                <p className="m-0 text-neutral-11 text-sm">
                  {group.reason}{" "}
                  <span className="text-muted-foreground tabular-nums">({group.vars.length})</span>
                </p>
                <p className="m-0 mt-1 flex flex-wrap gap-x-2 gap-y-0.5" dir="ltr">
                  {group.vars.map((name) => (
                    <code className="font-mono text-muted-foreground text-xs" key={name}>
                      {name}
                    </code>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

export function ImportPreview({
  languages,
  files,
  basePath,
}: {
  languages: readonly { id: string; name: string }[];
  /** File name by `language:mode`. */
  files: Readonly<Record<string, string>>;
  basePath: string;
}) {
  const { active, ready } = useDesignLanguage();
  const [mode, setMode] = React.useState<PreviewMode>("both");

  // Wait for the header's language before fetching, so the first file is the right one.
  const language = ready
    ? (languages.find((entry) => entry.id === active) ?? languages[0])
    : undefined;
  const file = language ? (files[`${language.id}:${mode}`] ?? "") : "";
  const path = file ? `${basePath}/${file}` : "";
  const loaded = useFile(path);
  const preview = React.useMemo(
    () => (loaded.text === null ? null : figmaPreview(loaded.text)),
    [loaded.text],
  );
  const fresh = loaded.fresh;

  let status = "Loading";
  if (fresh && preview)
    status = `${preview.total} variables in ${preview.collections.length} collections, ${preview.skippedTotal} skipped`;
  else if (fresh) status = "Not loaded";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <p className="m-0 max-w-xl text-neutral-11 text-sm">
          {language ? (
            <>
              Showing <span className="font-medium text-foreground">{language.name}</span>, the
              language in the site header. Switch it there to preview another.
            </>
          ) : (
            "Reading the language in the site header."
          )}
        </p>
        <div className="flex min-w-0 flex-col gap-2">
          <p className="m-0 font-medium text-foreground text-sm">Modes</p>
          <Segmented
            label="Modes"
            onValueChange={(label) => setMode(modeOf(label))}
            options={MODE_OPTIONS}
            value={MODE_LABEL[mode]}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2">
        {/* A gap, not a margin: margin on a <bdi> follows the bdi's own direction. */}
        <p
          aria-live="polite"
          className="m-0 flex min-w-0 flex-wrap gap-x-2 font-mono text-muted-foreground text-xs"
        >
          {file ? <bdi className="text-foreground">{file}</bdi> : null}
          {/* bdi: the line starts with a number, which an RTL page would move to its end. */}
          <bdi className="tabular-nums">{status}</bdi>
        </p>
        {path ? (
          <Button asChild className="ms-auto" size="sm" variant="ghost">
            <a href={path}>Open the file</a>
          </Button>
        ) : null}
      </div>

      {fresh && loaded.error ? (
        <p className="m-0 text-destructive-strong text-sm" role="alert">
          {file} did not load. {loaded.error}
        </p>
      ) : fresh && loaded.text !== null && !preview ? (
        <p className="m-0 text-destructive-strong text-sm" role="alert">
          {file} is not a Figma Variables export.
        </p>
      ) : preview ? (
        <AnimateIn preset="fadeUp">
          <div
            aria-busy={!fresh}
            className={cn(
              "transition-opacity duration-micro motion-reduce:transition-none",
              !fresh && "opacity-60",
            )}
          >
            <Preview key={preview.language.id} preview={preview} />
          </div>
        </AnimateIn>
      ) : (
        <div
          aria-busy="true"
          className="grid min-h-48 place-items-center rounded-lg border border-border border-dashed text-muted-foreground text-sm"
        >
          Loading the export
        </div>
      )}
    </div>
  );
}
