"use client";
// @brand-exempt: release notes name the packages they describe; no brand colour or domain literal.

/**
 * The releases, grouped by package and then by version, with three filters:
 * which package, which kind of change, and whether to hide releases that only
 * move dependencies. Every release keeps its anchor (`#ui-4-0-1`) whatever the
 * filters say, so a link from elsewhere lands on it with the defaults.
 *
 * The notes are rendered from the parsed inline nodes, never as HTML, and the
 * parser keeps only http(s) links; outbound links open in a new tab without a
 * referrer.
 */

import { Badge, Button, Toggle } from "@nebutra/ui/primitives";
import * as React from "react";
import { Segmented } from "@/components/segmented";
import {
  type Block,
  type Change,
  type ChangeKind,
  type DependencyBump,
  type Inline,
  isDependencyOnly,
  type PackageChangelog,
  type Release,
  releaseAnchor,
} from "@/lib/changelog";
import { BAND } from "../../../(tokens)/tokens/_components/primitives";

const KIND_ORDER: readonly ChangeKind[] = ["major", "minor", "patch"];

const KIND_LABEL: Record<ChangeKind, string> = {
  major: "Major",
  minor: "Minor",
  patch: "Patch",
};

const KIND_BADGE = {
  major: "amber-subtle",
  minor: "blue-subtle",
  patch: "gray-subtle",
} as const satisfies Record<ChangeKind, string>;

const ALL = "All";
const ANY = "Any";

/** `@scope/ui` → `ui`: the tab label and the section id. */
const shortName = (name: string) => name.split("/").pop() ?? name;

const LINK =
  "text-foreground underline decoration-border underline-offset-4 transition-colors duration-micro hover:decoration-foreground";

function Inlines({ nodes }: { nodes: readonly Inline[] }) {
  return nodes.map((node, index) => {
    // Parsed once from a static file and never reordered, so the position is the identity.
    const key = `${node.type}-${index}`;
    switch (node.type) {
      case "text":
        return <React.Fragment key={key}>{node.value}</React.Fragment>;
      case "code":
        return (
          <code
            className="rounded-[var(--radius-sm)] bg-muted px-1 py-px font-mono text-foreground text-ui"
            dir="ltr"
            key={key}
          >
            {node.value}
          </code>
        );
      case "strong":
        return (
          <strong className="font-medium text-foreground" key={key}>
            <Inlines nodes={node.children} />
          </strong>
        );
      case "em":
        return (
          <em key={key}>
            <Inlines nodes={node.children} />
          </em>
        );
      case "link":
        return (
          <a className={LINK} href={node.href} key={key} rel="noreferrer" target="_blank">
            <Inlines nodes={node.children} />
          </a>
        );
      default:
        return null;
    }
  });
}

function Blocks({ blocks }: { blocks: readonly Block[] }) {
  return blocks.map((block, index) =>
    block.type === "paragraph" ? (
      <p className="m-0" key={`p-${index}`}>
        <Inlines nodes={block.content} />
      </p>
    ) : (
      <ul className="m-0 flex list-disc flex-col gap-1.5 ps-5" key={`l-${index}`}>
        {block.items.map((item, itemIndex) => (
          <li key={`i-${itemIndex}`}>
            <Inlines nodes={item} />
          </li>
        ))}
      </ul>
    ),
  );
}

function ChangeEntry({ change }: { change: Change }) {
  return (
    <li className="flex flex-col gap-2">
      <p className="m-0 text-foreground">
        <Inlines nodes={change.summary} />
      </p>
      {change.body.length > 0 ? (
        <div className="flex flex-col gap-2.5 text-neutral-11 text-sm">
          <Blocks blocks={change.body} />
        </div>
      ) : null}
      {change.commit || change.author ? (
        <p className="m-0 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground text-xs">
          {change.commit ? (
            <a
              className={`${LINK} font-mono`}
              href={change.commit.url}
              rel="noreferrer"
              target="_blank"
            >
              {change.commit.hash}
            </a>
          ) : null}
          {change.author ? (
            <span>
              by{" "}
              <a className={LINK} href={change.author.url} rel="noreferrer" target="_blank">
                @{change.author.handle}
              </a>
            </span>
          ) : null}
        </p>
      ) : null}
    </li>
  );
}

function Dependencies({ bumps }: { bumps: readonly DependencyBump[] }) {
  return (
    <span className="inline-flex flex-wrap gap-x-2 gap-y-1">
      {bumps.map((bump) => (
        <code className="font-mono text-neutral-11 text-xs" dir="ltr" key={bump.name}>
          {bump.name}@{bump.version}
        </code>
      ))}
    </span>
  );
}

function ReleaseEntry({ name, release }: { name: string; release: Release }) {
  const anchor = releaseAnchor(name, release.version);
  const empty = release.changes.length === 0 && release.dependencies.length === 0;
  const dependencyOnly = isDependencyOnly(release);

  return (
    <article
      aria-labelledby={`${anchor}-title`}
      className="grid scroll-mt-24 gap-x-8 gap-y-3 border-border border-t py-6 md:grid-cols-[8rem_minmax(0,1fr)]"
      id={anchor}
    >
      <div className="flex items-center gap-2.5 md:flex-col md:items-start">
        <h3 className="m-0 font-mono text-base text-foreground" id={`${anchor}-title`}>
          <a
            className="text-foreground no-underline transition-colors duration-micro hover:text-neutral-11"
            href={`#${anchor}`}
          >
            {release.version}
          </a>
        </h3>
        {release.kind ? (
          <Badge size="sm" variant={KIND_BADGE[release.kind]}>
            {KIND_LABEL[release.kind]}
          </Badge>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        {empty ? (
          <p className="m-0 text-muted-foreground text-sm">No notes recorded for this version.</p>
        ) : null}
        {dependencyOnly ? (
          <p className="m-0 flex flex-col gap-1.5 text-muted-foreground text-sm sm:flex-row sm:items-baseline sm:gap-3">
            <span className="shrink-0">Dependency updates only</span>
            <Dependencies bumps={release.dependencies} />
          </p>
        ) : null}
        {release.changes.length > 0 ? (
          <ul className="m-0 flex list-none flex-col gap-5 p-0">
            {release.changes.map((change, index) => (
              <ChangeEntry change={change} key={change.commit?.hash ?? `change-${index}`} />
            ))}
          </ul>
        ) : null}
        {release.changes.length > 0 && release.dependencies.length > 0 ? (
          <p className="m-0 flex flex-col gap-1.5 text-muted-foreground text-sm sm:flex-row sm:items-baseline sm:gap-3">
            <span className="shrink-0">Also moves</span>
            <Dependencies bumps={release.dependencies} />
          </p>
        ) : null}
      </div>
    </article>
  );
}

export function ChangelogBrowser({ packages }: { packages: readonly PackageChangelog[] }) {
  const [pkg, setPkg] = React.useState(ALL);
  const [kind, setKind] = React.useState(ANY);
  const [notesOnly, setNotesOnly] = React.useState(false);

  const kinds = KIND_ORDER.filter((entry) =>
    packages.some((p) => p.releases.some((release) => release.kind === entry)),
  );
  const kindOptions = [ANY, ...kinds.map((entry) => KIND_LABEL[entry])];
  const packageOptions = [ALL, ...packages.map((entry) => shortName(entry.name))];

  const keep = (release: Release) =>
    (kind === ANY || (release.kind !== null && KIND_LABEL[release.kind] === kind)) &&
    (!notesOnly || release.changes.length > 0);

  const groups = packages
    .filter((entry) => pkg === ALL || shortName(entry.name) === pkg)
    .map((entry) => ({ entry, releases: entry.releases.filter(keep) }));
  const shown = groups.reduce((sum, group) => sum + group.releases.length, 0);
  const filtered = pkg !== ALL || kind !== ANY || notesOnly;

  return (
    <>
      <div
        className={`${BAND} flex flex-wrap items-center gap-x-6 gap-y-3 border-border border-t py-4`}
      >
        <Segmented label="Package" onValueChange={setPkg} options={packageOptions} value={pkg} />
        <Segmented label="Change type" onValueChange={setKind} options={kindOptions} value={kind} />
        <Toggle
          checked={notesOnly}
          direction="switch-first"
          labelCasing="normal"
          onChange={(next) => setNotesOnly(next)}
          size="small"
        >
          <span className="text-neutral-11 text-sm">Only releases with notes</span>
        </Toggle>
        <p aria-live="polite" className="m-0 text-muted-foreground text-sm tabular-nums md:ms-auto">
          {shown} {shown === 1 ? "release" : "releases"}
          {filtered ? " match" : ""}
        </p>
      </div>

      {groups.map(({ entry, releases }) =>
        releases.length > 0 ? (
          <section
            className={`${BAND} scroll-mt-20 border-border border-t py-10`}
            id={shortName(entry.name)}
            key={entry.name}
          >
            <h2
              className="m-0 font-mono text-foreground text-xl tracking-heading"
              id={`${shortName(entry.name)}-heading`}
            >
              <span dir="ltr">{entry.name}</span>
            </h2>
            <p className="m-0 mt-2 text-muted-foreground text-sm">
              Latest {entry.releases[0]?.version ?? "none"} · {releases.length} of{" "}
              {entry.releases.length} releases shown
            </p>
            <div className="mt-6 border-border border-b">
              {releases.map((release) => (
                <ReleaseEntry key={release.version} name={entry.name} release={release} />
              ))}
            </div>
          </section>
        ) : null,
      )}

      {shown === 0 ? (
        <div className={`${BAND} flex flex-col items-start gap-3 border-border border-t py-12`}>
          <p className="m-0 text-neutral-11">No release matches these filters.</p>
          <Button
            onClick={() => {
              setPkg(ALL);
              setKind(ANY);
              setNotesOnly(false);
            }}
            size="sm"
            variant="outline"
          >
            Clear filters
          </Button>
        </div>
      ) : null}
    </>
  );
}
