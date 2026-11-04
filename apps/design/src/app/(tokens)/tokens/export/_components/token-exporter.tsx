"use client";

/**
 * Pick a design language, a mode and a format; see the file, copy it, download
 * it, or take its fixed URL.
 *
 * The preview is the fetched file, not a re-serialization in the browser: the
 * text on screen is byte for byte what the Figma plugin, the MCP server or a
 * CLI gets from the same URL. The serializers stay on the server; this
 * component only receives the file names and the counts.
 */

import { Check, Copy, Download } from "@nebutra/icons";
import { useDesignLanguage } from "@nebutra/theme/language-switcher";
import { Button, CopyButton, ToggleGroup, ToggleGroupItem } from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import * as React from "react";
import { Segmented } from "@/components/segmented";
import { useCopy } from "@/lib/use-copy";
import { groupSkipped, skippedTokens } from "../_lib/export-skipped";

export type ExporterFormatId = "dtcg" | "figma" | "tailwind" | "css";
export type ExporterMode = "both" | "light" | "dark";

export interface ExporterLanguage {
  id: string;
  name: string;
  defaultMode: "light" | "dark";
  total: number;
  /** Tokens whose value this language's skin sets. */
  own: number;
}

export interface ExporterFormat {
  id: ExporterFormatId;
  label: string;
  description: string;
}

const MODE_LABEL: Record<ExporterMode, string> = {
  both: "Light and dark",
  light: "Light",
  dark: "Dark",
};
const MODE_OPTIONS = Object.values(MODE_LABEL);
const modeOf = (label: string) =>
  (Object.keys(MODE_LABEL) as ExporterMode[]).find((mode) => MODE_LABEL[mode] === label) ?? "both";

/** Lines shown in the preview. Copy and Download always give the whole file. */
const PREVIEW_LINES = 400;

const fileKey = (language: string, format: ExporterFormatId, mode: ExporterMode) =>
  `${language}:${format}:${mode}`;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
}

type FileResult = { text: string; error: null } | { text: null; error: string };

/** Each file, fetched once per URL and kept for switching back. The files are static. */
const fileRequests = new Map<string, Promise<FileResult>>();

function requestFile(url: string): Promise<FileResult> {
  let request = fileRequests.get(url);
  if (!request) {
    request = fetch(url)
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
    fileRequests.set(url, request);
  }
  return request;
}

/**
 * The file at `url`, read with use() over a deferred URL: the file on screen
 * stays until the next one has arrived, instead of a fallback. The deferred
 * URL starts empty, so the server render and hydration show the pending state
 * and nothing is fetched until the browser has the page.
 */
function useExportFile(url: string): { text: string | null; error: string | null; fresh: boolean } {
  const shown = React.useDeferredValue(url, "");
  const result = shown === "" ? null : React.use(requestFile(shown));
  return {
    text: result?.text ?? null,
    error: result?.error ?? null,
    fresh: result !== null && shown === url,
  };
}

export function TokenExporter({
  languages,
  formats,
  files,
  basePath,
}: {
  languages: readonly ExporterLanguage[];
  formats: readonly ExporterFormat[];
  /** File name by `language:format:mode`. */
  files: Readonly<Record<string, string>>;
  basePath: string;
}) {
  const { active, ready } = useDesignLanguage();
  const [picked, setPicked] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<ExporterMode>("both");
  const [format, setFormat] = React.useState<ExporterFormatId>(formats[0]?.id ?? "dtcg");
  const [origin, setOrigin] = React.useState("");
  const { copied, copy } = useCopy();

  React.useEffect(() => setOrigin(window.location.origin), []);

  // Until a language is picked here, follow the one the site is showing.
  const languageId = picked ?? (ready ? active : (languages[0]?.id ?? ""));
  const language = languages.find((entry) => entry.id === languageId) ?? languages[0];
  const formatEntry = formats.find((entry) => entry.id === format) ?? formats[0];
  const file = language ? (files[fileKey(language.id, format, mode)] ?? "") : "";
  const path = `${basePath}/${file}`;
  const loaded = useExportFile(file ? path : "");

  const text = loaded.text;
  const lines = React.useMemo(() => (text === null ? [] : text.split("\n")), [text]);
  const lineCount = text?.endsWith("\n") ? lines.length - 1 : lines.length;
  const preview = lines.slice(0, PREVIEW_LINES).join("\n");
  const bytes = React.useMemo(() => (text === null ? 0 : new Blob([text]).size), [text]);
  const skipped = React.useMemo(
    () => (text === null ? [] : groupSkipped(skippedTokens(text))),
    [text],
  );
  const skippedCount = skipped.reduce((sum, group) => sum + group.vars.length, 0);
  const fresh = loaded.fresh;

  if (!language || !formatEntry) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <Field label="Design language" id="export-language">
          <ToggleGroup
            aria-labelledby="export-language"
            className="max-w-full flex-wrap justify-start gap-0.5 rounded-md p-0.5"
            onValueChange={(next) => {
              if (typeof next === "string" && next !== "") setPicked(next);
            }}
            type="single"
            value={language.id}
          >
            {languages.map((entry) => (
              <ToggleGroupItem
                className="h-7 rounded-[var(--radius-sm)] px-2.5 text-xs active:scale-[0.97] motion-reduce:active:scale-100"
                key={entry.id}
                value={entry.id}
              >
                {entry.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <Field label="Mode" id="export-mode">
          <Segmented
            label="Mode"
            onValueChange={(label) => setMode(modeOf(label))}
            options={MODE_OPTIONS}
            value={MODE_LABEL[mode]}
          />
        </Field>
      </div>

      <Field label="Format" id="export-format">
        <Segmented
          label="Format"
          onValueChange={(label) =>
            setFormat(formats.find((entry) => entry.label === label)?.id ?? format)
          }
          options={formats.map((entry) => entry.label)}
          value={formatEntry.label}
        />
        <p className="m-0 mt-2 max-w-3xl text-muted-foreground text-sm">
          {formatEntry.description}
          {mode === "both" ? ` ${language.name} opens in ${language.defaultMode} mode.` : null}
        </p>
      </Field>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-border border-b px-3 py-2">
          {/* A gap, not ms-2: margin on a <bdi> follows the bdi's own direction, not the page's. */}
          <p
            className="m-0 flex min-w-0 flex-wrap gap-x-2 font-mono text-muted-foreground text-xs"
            aria-live="polite"
          >
            <bdi className="text-foreground">{file}</bdi>
            {fresh && text !== null ? (
              <bdi className="tabular-nums">
                {lineCount.toLocaleString("en")} lines, {formatBytes(bytes)}
              </bdi>
            ) : (
              <span>{fresh && loaded.error ? "Not loaded" : "Loading"}</span>
            )}
          </p>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="ghost">
              <a download={file} href={path}>
                <Download aria-hidden size={14} />
                Download
              </a>
            </Button>
            <Button
              disabled={!fresh || text === null}
              onClick={() => {
                if (text !== null) void copy(text, file);
              }}
              size="sm"
              variant="outline"
            >
              {copied === file ? <Check aria-hidden size={14} /> : <Copy aria-hidden size={14} />}
              {copied === file ? "Copied" : "Copy file"}
            </Button>
          </div>
        </div>
        {loaded.error && fresh ? (
          <p className="m-0 p-4 text-destructive-strong text-sm" role="alert">
            {file} did not load. {loaded.error} The download link still points at it.
          </p>
        ) : (
          <pre
            aria-busy={!fresh}
            className={cn(
              "m-0 max-h-[28rem] min-h-48 overflow-auto p-4 font-mono text-foreground text-xs leading-relaxed",
              !fresh && "opacity-60",
            )}
            dir="ltr"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region has to be reachable by keyboard.
            tabIndex={0}
          >
            <code>{text === null ? "" : preview}</code>
          </pre>
        )}
        {fresh && lineCount > PREVIEW_LINES ? (
          <p className="m-0 border-border border-t px-3 py-2 text-muted-foreground text-xs">
            Showing the first {PREVIEW_LINES} of {lineCount.toLocaleString("en")} lines. Copy file
            and Download give the whole file.
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-4">
          <p className="m-0 font-medium text-foreground text-sm">Fixed URL</p>
          <p className="m-0 text-muted-foreground text-sm">
            Fetch this from a plugin, a script or CI. It changes only when the tokens do.
          </p>
          <div className="flex min-w-0 items-center gap-2">
            <code className="min-w-0 flex-1 break-all font-mono text-foreground text-xs" dir="ltr">
              {origin}
              {path}
            </code>
            <CopyButton
              label="Copy URL"
              size="sm"
              successMessage="Copied the URL"
              value={`${origin}${path}`}
              variant="outline"
            />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-4">
          <p className="m-0 font-medium text-foreground text-sm">In this file</p>
          <p className="m-0 text-muted-foreground text-sm">
            {language.total} tokens
            {language.own > 0
              ? `, ${language.own} of them set by ${language.name}`
              : ", all from the default language"}
            .{" "}
            {fresh && text !== null
              ? skippedCount > 0
                ? `${skippedCount} cannot be written in this format and are listed below.`
                : "Every token is written."
              : null}
          </p>
          {fresh && skippedCount > 0 ? (
            <details className="text-sm">
              <summary className="cursor-pointer text-foreground">
                {skippedCount} left out, by reason
              </summary>
              <ul className="m-0 mt-2 flex list-none flex-col gap-3 p-0">
                {skipped.map((group) => (
                  <li key={group.reason}>
                    <p className="m-0 text-neutral-11">
                      {group.reason}{" "}
                      <span className="text-muted-foreground tabular-nums">
                        ({group.vars.length})
                      </span>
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
            </details>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="m-0 font-medium text-foreground text-sm" id={id}>
        {label}
      </p>
      {children}
    </div>
  );
}
