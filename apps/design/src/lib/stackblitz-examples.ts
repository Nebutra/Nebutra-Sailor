import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { type ComponentEntry, GROUPS } from "./components/registry";
import { demoExamples } from "./mcp/examples";
import { requireRepoFile } from "./mcp/repo";
import { siteUrl } from "./page-actions";
import { type PublishedVersions, type StackBlitzProject, stackblitzProject } from "./stackblitz";
import {
  type GateReason,
  type PublishedExports,
  publishedVersions,
  runnableExample,
} from "./stackblitz-gate";
import published from "./stackblitz-published.generated.json";
import rendered from "./stackblitz-rendered.generated.json";

/**
 * The Open in StackBlitz examples of one component page.
 *
 * Two gates, both checked when the page is built. The static one
 * (stackblitz-gate.ts) keeps snippets whose every name the published packages
 * export. That is not enough: a snippet showing one prop of a compound part
 * parses and resolves, then throws in a fresh app because the part has no
 * root around it. So the second gate is a record of each project actually
 * rendered in a browser on the published packages, written by
 * `scripts/stackblitz-render.mjs`. A project is offered only when its hash is
 * in that record, against the versions the record was taken with, so a
 * snippet edited since then hides its button until the check is run again.
 *
 * Server only.
 */

/** `stackblitz-rendered.generated.json`. */
export interface RenderRecord {
  checked: string;
  /** The versions the projects were installed at. */
  versions: PublishedVersions;
  /** `<slug>#<id>` to the hash of a project that rendered without an error or warning. */
  examples: Record<string, string>;
  /** `<slug>#<id>` to the first error of a project that did not. */
  failed: Record<string, string>;
}

export const PUBLISHED = published as PublishedExports;
const RENDERED = rendered as RenderRecord;

/** What `stackblitzProject` is called with, less the versions. */
export type ProjectInput = Omit<Parameters<typeof stackblitzProject>[0], "versions">;

export interface StackBlitzExample {
  /** The `State` id on the page. */
  id: string;
  /** The example's heading. */
  title: string;
  input: ProjectInput;
}

export interface StackBlitzCandidate extends StackBlitzExample {
  /** `<slug>#<id>`, the key in the render record. */
  key: string;
  hash: string;
}

export interface HiddenExample {
  id: string;
  reason: GateReason | "unrendered";
  detail?: string;
}

export function projectHash(project: StackBlitzProject): string {
  return createHash("sha256").update(JSON.stringify(project.files)).digest("hex");
}

/** Every example on the page that passes the static gate, as a project. */
export function stackblitzCandidates(
  entry: ComponentEntry,
  options: { published?: PublishedExports } = {},
): { candidates: StackBlitzCandidate[]; hidden: HiddenExample[] } {
  const exports = options.published ?? PUBLISHED;
  const versions = publishedVersions(exports);
  const demoSource = readFileSync(
    requireRepoFile(`apps/design/src/lib/components/demos/${entry.slug}.tsx`),
    "utf8",
  );
  const fallbackImportPath =
    GROUPS.find((group) => group.id === entry.group)?.importPath ?? "@nebutra/ui";

  const candidates: StackBlitzCandidate[] = [];
  const hidden: HiddenExample[] = [];
  for (const example of demoExamples(entry.slug)) {
    const result = runnableExample({
      code: example.code,
      demoSource,
      fallbackImportPath,
      covers: entry.covers,
      published: exports,
    });
    if (!result.runnable) {
      hidden.push({
        id: example.id,
        reason: result.reason,
        ...(result.detail ? { detail: result.detail } : {}),
      });
      continue;
    }
    const input: ProjectInput = {
      title: `${entry.name}: ${example.title}`,
      description: `The ${example.title} example from ${siteUrl(`/components/${entry.slug}#${example.id}`)}.`,
      name: `${entry.slug}-${example.id}`,
      app: result.app,
    };
    candidates.push({
      id: example.id,
      title: example.title,
      input,
      key: `${entry.slug}#${example.id}`,
      hash: projectHash(stackblitzProject({ ...input, versions })),
    });
  }
  return { candidates, hidden };
}

function sameVersions(a: PublishedVersions, b: PublishedVersions): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

/** The examples the page offers Open in StackBlitz for, and why the rest are not. */
export function stackblitzExamples(
  entry: ComponentEntry,
  options: { published?: PublishedExports; rendered?: RenderRecord } = {},
): { examples: StackBlitzExample[]; hidden: HiddenExample[]; versions: PublishedVersions } {
  const exports = options.published ?? PUBLISHED;
  const record = options.rendered ?? RENDERED;
  const versions = publishedVersions(exports);
  const current = sameVersions(record.versions, versions);
  const { candidates, hidden } = stackblitzCandidates(entry, { published: exports });

  const examples: StackBlitzExample[] = [];
  for (const { key, hash, ...example } of candidates) {
    if (current && record.examples[key] === hash) {
      examples.push(example);
      continue;
    }
    const failure = current ? record.failed[key] : undefined;
    hidden.push({ id: example.id, reason: "unrendered", ...(failure ? { detail: failure } : {}) });
  }
  return { examples, hidden, versions };
}
