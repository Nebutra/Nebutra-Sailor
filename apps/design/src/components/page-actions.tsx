"use client";

import { ArrowUpRight, Check, Copy, FileText, Lightning, LogoGithub, Robot } from "@nebutra/icons";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  SplitButton,
} from "@nebutra/ui/primitives";
import Link from "next/link";
import * as React from "react";
import { askPrompt, chatGptUrl, claudeUrl, MCP_PAGE, siteUrl } from "@/lib/page-actions";
import type { PublishedVersions } from "@/lib/stackblitz";
import { useCopy } from "@/lib/use-copy";
import { openInStackBlitz, type RunnableExample } from "./page-actions-example";

/**
 * The page's actions: copy it as Markdown, read it as Markdown, hand it to an
 * assistant, connect the MCP server, edit its files, and run its examples.
 *
 * Mountable on any page. A page that has its Markdown in hand passes
 * `markdown`; one with a Markdown route passes `markdownPath`, fetched the
 * first time the reader points at or focuses Copy page, so a page view costs
 * nothing. Items without data (no Markdown URL, no files, no runnable
 * example) are left out rather than shown disabled.
 */

export interface PageEditFile {
  /** What the file holds, in the reader's terms. */
  label: string;
  /** Repo-relative path, shown under the label. */
  path: string;
  /** The file in GitHub's editor. */
  href: string;
}

export interface PageActionsProps {
  /** The page as Markdown, when the server already has it. */
  markdown?: string;
  /** Site path of the page's Markdown, e.g. `/components/button.md`. */
  markdownPath?: string;
  /** The page's own path. The assistant prompt points here when there is no Markdown route. */
  pagePath: string;
  editFiles?: readonly PageEditFile[];
  /** Examples the server found runnable on the published packages. */
  examples?: readonly RunnableExample[];
  versions?: PublishedVersions;
}

const EXTERNAL = { rel: "noreferrer", target: "_blank" } as const;

// Two-line rows, laid out the way the header's language menu lays out its own.
const ROW = "min-h-9 items-start gap-3 py-2";

function Row({
  icon,
  title,
  description,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <>
      {icon ? (
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-4 shrink-0 items-center justify-center text-muted-foreground [&>svg]:size-full"
        >
          {icon}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-foreground text-ui">{title}</span>
        {/* Isolated, so an English line that opens with a number keeps its
            order under dir="rtl" ("5 files", not "files … 5"). */}
        {description ? (
          <span className="text-muted-foreground text-xs">
            <bdi>{description}</bdi>
          </span>
        ) : null}
      </span>
    </>
  );
}

/** A repo path that wraps between segments, never inside a file name. */
function FilePath({ path }: { path: string }) {
  const segments = path.split("/");
  return (
    <span className="font-mono" dir="ltr" translate="no">
      {segments.map((segment, index) => (
        // Segments repeat ("src"); the path up to each one does not.
        <React.Fragment key={segments.slice(0, index + 1).join("/")}>
          {segment}
          {index < segments.length - 1 ? (
            <>
              /<wbr />
            </>
          ) : null}
        </React.Fragment>
      ))}
    </span>
  );
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function PageActions({
  markdown,
  markdownPath,
  pagePath,
  editFiles = [],
  examples = [],
  versions,
}: PageActionsProps) {
  const { copied, copy } = useCopy();
  const [loading, setLoading] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const pending = React.useRef<Promise<string> | null>(null);
  // The fetched Markdown, once it has arrived. Copying from it is synchronous,
  // so the clipboard write stays inside the click that asked for it.
  const fetched = React.useRef<string | null>(null);

  const load = React.useCallback((): Promise<string> | null => {
    if (markdown !== undefined) return Promise.resolve(markdown);
    if (!markdownPath) return null;
    if (!pending.current) {
      const request = fetch(markdownPath)
        .then((response) => {
          if (!response.ok) throw new Error(`${response.status}`);
          return response.text();
        })
        .then((text) => {
          fetched.current = text;
          return text;
        });
      // A failed fetch is not kept, so the next attempt asks again.
      request.catch(() => {
        if (pending.current === request) pending.current = null;
      });
      pending.current = request;
    }
    return pending.current;
  }, [markdown, markdownPath]);

  const copyPage = async () => {
    setFailed(false);
    let text = markdown ?? fetched.current;
    if (text === null) {
      // Clicked before the prefetch landed: show the wait, then copy.
      const request = load();
      if (!request) return;
      setLoading(true);
      try {
        text = await request;
      } catch {
        setFailed(true);
        return;
      } finally {
        setLoading(false);
      }
    }
    await copy(text, "page");
  };

  const prompt = askPrompt(siteUrl(markdownPath ?? pagePath));
  const canCopy = markdown !== undefined || Boolean(markdownPath);
  const runnable = versions ? examples : [];
  const released = [...new Set(Object.values(versions ?? {}))];
  const release = released.length === 1 ? `${released[0]} from npm` : "the npm releases";

  const menu = (
    <>
      {markdownPath ? (
        <DropdownMenuItem className={ROW} render={<a href={markdownPath} {...EXTERNAL} />}>
          <Row
            description="This page as plain text, in a new tab"
            icon={<FileText />}
            title="View as Markdown"
          />
        </DropdownMenuItem>
      ) : null}
      <DropdownMenuItem className={ROW} render={<a href={chatGptUrl(prompt)} {...EXTERNAL} />}>
        <Row
          description="Ask about this page in a new chat"
          icon={<ArrowUpRight />}
          title="Open in ChatGPT"
        />
      </DropdownMenuItem>
      <DropdownMenuItem className={ROW} render={<a href={claudeUrl(prompt)} {...EXTERNAL} />}>
        <Row
          description="Ask about this page in a new chat"
          icon={<ArrowUpRight />}
          title="Open in Claude"
        />
      </DropdownMenuItem>
      <DropdownMenuItem className={ROW} render={<Link href={MCP_PAGE} />}>
        <Row
          description="Every page, token and icon, in your editor"
          icon={<Robot />}
          title="Connect via MCP"
        />
      </DropdownMenuItem>
      {editFiles.length > 0 || runnable.length > 0 ? <DropdownMenuSeparator /> : null}
      {editFiles.length > 0 ? (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className={`${ROW} [&>svg:last-child]:mt-0.5`}>
            <Row
              description={count(
                editFiles.length,
                "file builds this page",
                "files build this page",
              )}
              icon={<LogoGithub />}
              title="Edit on GitHub"
            />
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-80 p-1">
            {editFiles.map((file) => (
              <DropdownMenuItem
                className={ROW}
                key={file.path}
                render={<a href={file.href} {...EXTERNAL} />}
              >
                <Row description={<FilePath path={file.path} />} title={file.label} />
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      ) : null}
      {runnable.length > 0 && versions ? (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className={`${ROW} [&>svg:last-child]:mt-0.5`}>
            <Row
              description={`${count(runnable.length, "example", "examples")}, on ${release}`}
              icon={<Lightning />}
              title="Open in StackBlitz"
            />
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-64 p-1">
            {runnable.map((example) => (
              <DropdownMenuItem
                className="min-h-9"
                key={example.id}
                onClick={() => openInStackBlitz(example, versions)}
              >
                <span className="truncate">{example.title}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      ) : null}
    </>
  );

  const status = failed
    ? "Could not copy the page. Try again, or use View as Markdown."
    : copied === "page"
      ? "Page copied as Markdown."
      : "";

  return (
    <>
      <SplitButton
        buttonProps={{
          disabled: !canCopy,
          loading,
          onClick: copyPage,
          onFocus: () => load(),
          onPointerEnter: () => load(),
          prefix: copied === "page" ? <Check /> : <Copy />,
          size: "small",
          type: "secondary",
        }}
        menuAlignment="bottom-end"
        menuButtonLabel="More page actions"
        menuItems={menu}
        menuProps={{ width: 288 }}
      >
        {copied === "page" ? "Copied" : "Copy page"}
      </SplitButton>
      <span aria-live="polite" className="sr-only">
        {status}
      </span>
    </>
  );
}
