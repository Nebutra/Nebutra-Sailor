import { brand } from "@nebutra/brand/metadata";
import { SITE_ORIGIN } from "./site";

/**
 * The links behind a page's actions menu: the page as Markdown, the same page
 * handed to an assistant, the MCP server, and the files to edit on GitHub.
 *
 * Pure and client-safe. Whether a file exists is asked by the caller, which
 * runs on the server, so this module never reaches for the filesystem.
 */

/** The repository, composed from the brand the way the icon request link is. */
export const REPO_URL = `${brand.social.github.replace(/\/+$/u, "")}/${brand.name}-Sailor`;
const REPO_BRANCH = "main";

/** Where the menu's Connect via MCP item goes: the page that says how to add the server. */
export const MCP_PAGE = "/develop/mcp";

const SLUG = /^[a-z0-9-]+$/u;

/** GitHub's editor for one repo-relative file on main. */
export function editUrl(path: string): string {
  if (path.startsWith("/") || path.split("/").includes("..")) {
    throw new Error(`[apps/design/page-actions] "${path}" is not a repo-relative path`);
  }
  const escaped = path.split("/").map(encodeURIComponent).join("/");
  return `${REPO_URL}/edit/${REPO_BRANCH}/${escaped}`;
}

/**
 * `/components/<slug>.md`. Next cannot give a dynamic segment a `.md` suffix,
 * so the route lives at `/components/<slug>/markdown` and a rewrite in
 * next.config.ts serves it at the `.md` URL; this is the URL every link uses.
 */
export function componentMarkdownPath(slug: string): string {
  if (!SLUG.test(slug)) throw new Error(`[apps/design/page-actions] bad component slug "${slug}"`);
  return `/components/${slug}.md`;
}

/** `/templates/<slug>.md`: a template page as Markdown, served the same way. */
export function templateMarkdownPath(slug: string): string {
  if (!SLUG.test(slug)) throw new Error(`[apps/design/page-actions] bad template slug "${slug}"`);
  return `/templates/${slug}.md`;
}

/** A site path on the deployed origin, for links that leave the site. */
export function siteUrl(path: string): string {
  if (!path.startsWith("/")) {
    throw new Error(`[apps/design/page-actions] "${path}" must start with "/"`);
  }
  return `${SITE_ORIGIN}${path}`;
}

/**
 * The prompt an assistant is opened with. It carries the URL, not the page:
 * component pages run to 30 KB of Markdown, past what a query string holds.
 */
export function askPrompt(url: string): string {
  return `Read ${url}, I want to ask questions about it.`;
}

/** A new ChatGPT chat with the prompt filled in. `hints=search` lets it fetch the URL. */
export function chatGptUrl(prompt: string): string {
  return `https://chatgpt.com/?${new URLSearchParams({ hints: "search", q: prompt })}`;
}

/** A new Claude chat with the prompt filled in and not yet sent. */
export function claudeUrl(prompt: string): string {
  return `https://claude.ai/new?${new URLSearchParams({ q: prompt })}`;
}

export interface EditFile {
  /** What the file holds, in the reader's terms. */
  label: string;
  /** Repo-relative path. */
  path: string;
}

const COMPONENTS_DIR = "apps/design/src/lib/components";

/**
 * The files a component page is built from, in the order the page shows them.
 * A section the page does not render has no file here, and neither does a
 * path `exists` says is missing, so the menu never links to a 404.
 */
export function componentEditFiles({
  slug,
  sourceFile,
  playground,
  guidance,
  exists,
}: {
  slug: string;
  /** The component's source, repo-relative (`derive(entry).sourceFile`). */
  sourceFile: string;
  /** Whether the page renders a playground. */
  playground: boolean;
  /** Whether the page renders keyboard, accessibility or do and don't guidance. */
  guidance: boolean;
  exists: (path: string) => boolean;
}): EditFile[] {
  if (!SLUG.test(slug)) throw new Error(`[apps/design/page-actions] bad component slug "${slug}"`);
  const ownGuidance = `${COMPONENTS_DIR}/guidance-parts/${slug}.ts`;
  const files: (EditFile | null)[] = [
    playground ? { label: "Playground", path: `${COMPONENTS_DIR}/docs/${slug}.tsx` } : null,
    { label: "Examples", path: `${COMPONENTS_DIR}/demos/${slug}.tsx` },
    guidance
      ? {
          label: "Guidance",
          path: exists(ownGuidance) ? ownGuidance : `${COMPONENTS_DIR}/guidance.ts`,
        }
      : null,
    { label: "Component source", path: sourceFile },
    { label: "Name and summary", path: `${COMPONENTS_DIR}/registry.ts` },
  ];
  return files.filter((file): file is EditFile => file !== null && exists(file.path));
}
