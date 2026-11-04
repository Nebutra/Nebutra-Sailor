import { CHANGELOG_SOURCES } from "@/lib/changelog-sources";

/**
 * Release notes for the design packages, parsed from the CHANGELOG.md files
 * changesets writes.
 *
 * The text arrives compiled in (`changelog-sources.ts`), never read from disk at
 * request time, so the page can render anywhere the bundle runs. Parsing is
 * plain string work and knows only the shape changesets emits: a `# name`
 * title, a `## version` per release, `### Major|Minor|Patch Changes` sections,
 * and one `- ` entry per change, its continuation indented two spaces.
 *
 * Two entry shapes get special treatment because they are not prose. The
 * "Updated dependencies" entry becomes a list of version bumps, which is what
 * it is. The changesets prefix — commit link, "Thanks @someone!" — is lifted
 * out so the summary reads as a sentence and the commit can sit beside it.
 */

export type Inline =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "strong"; children: Inline[] }
  | { type: "em"; children: Inline[] }
  | { type: "link"; href: string; children: Inline[] };

export type Block = { type: "paragraph"; content: Inline[] } | { type: "list"; items: Inline[][] };

export type ChangeKind = "major" | "minor" | "patch";

export interface Change {
  kind: ChangeKind;
  /** The first paragraph: what changed, in a sentence. */
  summary: Inline[];
  /** Everything under it: further paragraphs and lists. */
  body: Block[];
  commit?: { hash: string; url: string };
  author?: { handle: string; url: string };
}

export interface DependencyBump {
  name: string;
  version: string;
}

export interface Release {
  version: string;
  /** The largest section the release has; null when it has none at all. */
  kind: ChangeKind | null;
  changes: Change[];
  dependencies: DependencyBump[];
}

export interface PackageChangelog {
  name: string;
  releases: Release[];
}

export const CHANGELOG_PACKAGES = Object.keys(CHANGELOG_SOURCES) as ReadonlyArray<
  keyof typeof CHANGELOG_SOURCES
>;

export type ChangelogPackage = (typeof CHANGELOG_PACKAGES)[number];

const KIND_RANK: Record<ChangeKind, number> = { patch: 0, minor: 1, major: 2 };

/** A release whose only content is other packages moving to new versions. */
export function isDependencyOnly(release: Release): boolean {
  return release.changes.length === 0 && release.dependencies.length > 0;
}

/** `@nebutra/ui` + `4.0.1` → `ui-4-0-1`: stable, and valid as a fragment. */
export function releaseAnchor(name: string, version: string): string {
  const short = name.replace(/^@[^/]+\//, "");
  return `${short}-${version}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

// ─── Inline ─────────────────────────────────────────────────────────────────

const SAFE_HREF = /^https?:\/\//i;

/** Index of the `]` that closes the `[` at `open`, honouring nested brackets. */
function closingBracket(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === "`") {
      const end = text.indexOf("`", i + 1);
      if (end === -1) return -1;
      i = end;
    } else if (c === "[") depth++;
    else if (c === "]" && --depth === 0) return i;
  }
  return -1;
}

const isWordChar = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(c);

/**
 * The inline markdown changesets entries use: code spans, links, `**strong**`
 * and `_em_` / `*em*`. Anything unmatched stays text. Links that are not
 * http(s) keep their label and lose the link.
 */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let buffer = "";
  const flush = () => {
    if (buffer) out.push({ type: "text", value: buffer });
    buffer = "";
  };

  let i = 0;
  while (i < text.length) {
    const c = text[i] as string;

    if (c === "`") {
      const end = text.indexOf("`", i + 1);
      if (end > i + 1) {
        flush();
        out.push({ type: "code", value: text.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    if (c === "[") {
      const close = closingBracket(text, i);
      if (close > i && text[close + 1] === "(") {
        const end = text.indexOf(")", close + 2);
        if (end > close) {
          // A URL may itself hold parentheses (`javascript:alert(1)`); take the
          // balanced span so the remainder does not leak back in as text.
          let depth = 0;
          let stop = -1;
          for (let j = close + 1; j < text.length; j++) {
            if (text[j] === "(") depth++;
            else if (text[j] === ")" && --depth === 0) {
              stop = j;
              break;
            }
          }
          if (stop > close) {
            const label = parseInline(text.slice(i + 1, close));
            const href = text.slice(close + 2, stop).trim();
            flush();
            if (SAFE_HREF.test(href)) out.push({ type: "link", href, children: label });
            else out.push(...label);
            i = stop + 1;
            continue;
          }
        }
      }
    }

    if (c === "*" && text[i + 1] === "*") {
      const end = text.indexOf("**", i + 2);
      if (end > i + 2) {
        flush();
        out.push({ type: "strong", children: parseInline(text.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }

    // Emphasis opens at a word boundary and closes before one, so
    // snake_case_names and a lone `*` are left alone.
    if ((c === "_" || c === "*") && !isWordChar(text[i - 1]) && text[i + 1] !== " ") {
      let end = text.indexOf(c, i + 1);
      while (end !== -1 && (isWordChar(text[end + 1]) || text[end - 1] === " ")) {
        end = text.indexOf(c, end + 1);
      }
      if (end > i + 1) {
        flush();
        out.push({ type: "em", children: parseInline(text.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    }

    buffer += c;
    i++;
  }
  flush();
  return out;
}

// ─── Blocks ─────────────────────────────────────────────────────────────────

const RELEASE = /^## (\S+)\s*$/;
const SECTION = /^### (Major|Minor|Patch) Changes\s*$/;
const ENTRY = /^- (.*)$/;
const DEPENDENCIES = /^Updated dependencies(?: \[.*\])?:\s*$/;
const DEPENDENCY = /^- (@?[^@\s]+)@(\S+)\s*$/;
const PREFIX =
  /^\[`([0-9a-f]{7,40})`\]\((https?:\/\/[^)]+)\)(?:\s+Thanks \[@([^\]]+)\]\((https?:\/\/[^)]+)\)!)?\s+-\s+/;

/** Paragraphs and lists from lines already dedented to the entry's own column. */
function blocks(lines: readonly string[]): Block[] {
  const out: Block[] = [];
  let paragraph: string[] = [];
  let list: string[][] | null = null;

  const endParagraph = () => {
    if (paragraph.length)
      out.push({ type: "paragraph", content: parseInline(paragraph.join(" ")) });
    paragraph = [];
  };
  const endList = () => {
    if (list?.length) {
      out.push({ type: "list", items: list.map((item) => parseInline(item.join(" "))) });
    }
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      endParagraph();
      endList();
      continue;
    }
    const item = ENTRY.exec(line);
    if (item) {
      endParagraph();
      list ??= [];
      list.push([(item[1] ?? "").trim()]);
      continue;
    }
    const current: string[][] | null = list;
    if (current && /^\s/.test(line)) {
      current[current.length - 1]?.push(line.trim());
      continue;
    }
    endList();
    paragraph.push(line.trim());
  }
  endParagraph();
  endList();
  return out;
}

function dedent(line: string): string {
  return line.startsWith("  ") ? line.slice(2) : line.trimStart();
}

/** One `- ` entry and its continuation lines, into a change or dependency bumps. */
function readEntry(
  first: string,
  rest: readonly string[],
  kind: ChangeKind,
): Change | DependencyBump[] {
  const lines = rest.map(dedent);

  if (DEPENDENCIES.test(first)) {
    return lines.flatMap((line) => {
      const match = DEPENDENCY.exec(line.trim());
      return match ? [{ name: match[1] ?? "", version: match[2] ?? "" }] : [];
    });
  }

  // The summary is the entry's first paragraph: lines up to a blank or a list.
  const summaryLines = [first];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (!line.trim() || ENTRY.test(line)) break;
    summaryLines.push(line.trim());
    index++;
  }

  let summary = summaryLines.join(" ").trim();
  const change: Change = { kind, summary: [], body: blocks(lines.slice(index)) };
  const prefix = PREFIX.exec(summary);
  if (prefix) {
    change.commit = { hash: prefix[1] ?? "", url: prefix[2] ?? "" };
    if (prefix[3] && prefix[4]) change.author = { handle: prefix[3], url: prefix[4] };
    summary = summary.slice(prefix[0].length);
  }
  change.summary = parseInline(summary);
  return change;
}

export function parseChangelog(markdown: string): PackageChangelog {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const title = lines.find((line) => line.startsWith("# "));
  if (!title) throw new Error("[apps/design] a CHANGELOG.md needs a `# package` title");

  const releases: Release[] = [];
  let release: Release | null = null;
  let kind: ChangeKind | null = null;
  let entry: { first: string; rest: string[] } | null = null;

  const endEntry = () => {
    if (entry && release && kind) {
      const read = readEntry(entry.first, entry.rest, kind);
      if (Array.isArray(read)) release.dependencies.push(...read);
      else release.changes.push(read);
    }
    entry = null;
  };

  for (const line of lines) {
    const version = RELEASE.exec(line);
    if (version) {
      endEntry();
      release = { version: version[1] ?? "", kind: null, changes: [], dependencies: [] };
      releases.push(release);
      kind = null;
      continue;
    }
    const section = SECTION.exec(line);
    if (section && release) {
      endEntry();
      kind = (section[1] ?? "patch").toLowerCase() as ChangeKind;
      if (release.kind === null || KIND_RANK[kind] > KIND_RANK[release.kind]) release.kind = kind;
      continue;
    }
    if (!release || !kind) continue;
    const start = ENTRY.exec(line);
    if (start) {
      endEntry();
      entry = { first: (start[1] ?? "").trim(), rest: [] };
      continue;
    }
    const open: { first: string; rest: string[] } | null = entry;
    if (open) open.rest.push(line);
  }
  endEntry();

  return { name: title.slice(2).trim(), releases };
}

let cache: PackageChangelog[] | null = null;

/** The four packages' changelogs, parsed once per server process. */
export function changelogs(): PackageChangelog[] {
  cache ??= CHANGELOG_PACKAGES.map((name) => parseChangelog(CHANGELOG_SOURCES[name]));
  return cache;
}
