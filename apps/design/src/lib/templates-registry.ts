/**
 * The page templates as a shadcn registry: `npx shadcn@latest add <url>`
 * writes a template into a Next.js App Router project, the way ArcoPro hands
 * you the pages rather than screenshots of them.
 *
 * Each template is a `registry:block` of two files: the template itself, at
 * `templates/<name>.tsx`, and the route module from `templateUsage()`, at the
 * app route the kit draws it for. The CLI puts both under `src/` when the
 * project has one, so the page's `@/templates/...` import resolves either way.
 * The app frame is an item of its own that the app templates name by URL, so
 * it is written once however many templates use it.
 *
 * Built only from the model and the bundled sources: the route that serves it
 * reads no files, and `templates-registry.test.ts` validates every item against
 * shadcn's own schemas.
 */

import {
  FRAME_FILE,
  TEMPLATES,
  type TemplateMeta,
  templateBySlug,
  templateUsage,
} from "./templates";

export const REGISTRY_NAME = "nebutra-templates";
export const FRAME_ITEM = "app-frame";

const SCHEMA = "https://ui.shadcn.com/schema";

/**
 * The @nebutra/ui release the templates are written against. They import APIs
 * that came after 4.0.1 (SettingsSection, MetricStrip, NumberField, the
 * sidebar's usage meter), so the packages are pinned to it: until it is on npm,
 * `shadcn add` stops at the install step instead of writing files that do not
 * compile. ui, icons and tokens are one fixed changeset group and share it.
 * Raise it when a template starts using an API from a later release.
 */
export const SYSTEM_VERSION = "4.1.0";

/** Packages released with the system, pinned to SYSTEM_VERSION. */
const SYSTEM_PACKAGE = /^@nebutra\//;

/** React and Next come with the app; listing them would make the CLI reinstall them. */
const FRAMEWORK = /^(react|react-dom|next)$/;

/**
 * What `@nebutra/ui/styles.css` (the preset) imports, minus Tailwind: a project
 * that runs the shadcn CLI already has `@import "tailwindcss"`, and a second one
 * would emit every utility twice. The test holds this to preset.css.
 */
const SYSTEM_CSS = [
  '@import "@nebutra/tokens/styles.css"',
  '@import "@nebutra/tokens/project.css"',
  '@import "@nebutra/tokens/recipe.css"',
  '@import "@nebutra/ui/styles/sources.css"',
  '@import "@nebutra/ui/typography/fonts.css"',
  "@custom-variant dark (&:is(.dark *))",
] as const;

export interface RegistryFile {
  path: string;
  type: "registry:component" | "registry:page";
  target: string;
  content: string;
}

export interface RegistryItem {
  $schema: string;
  name: string;
  type: "registry:block" | "registry:component";
  title: string;
  description: string;
  categories: string[];
  dependencies: string[];
  registryDependencies?: string[];
  files: RegistryFile[];
  css: Record<string, Record<string, never>>;
  docs: string;
}

export type RegistryIndexItem = Omit<RegistryItem, "$schema" | "files"> & {
  files: Omit<RegistryFile, "content">[];
};

export interface RegistryIndex {
  $schema: string;
  name: string;
  homepage: string;
  items: RegistryIndexItem[];
}

export function registryIndexUrl(origin: string): string {
  return `${origin}/r/registry.json`;
}

export function registryItemUrl(origin: string, name: string): string {
  return `${origin}/r/${name}.json`;
}

/** The frame first, then the templates in model order. */
export function registryItemNames(): string[] {
  return [FRAME_ITEM, ...TEMPLATES.map((t) => t.slug)];
}

/** Static params for `/r/[item]`: the index and one file per item. */
export function registryRouteFiles(): string[] {
  return ["registry.json", ...registryItemNames().map((name) => `${name}.json`)];
}

/** `npx shadcn@latest add <url>` for each package manager, in shadcn's own wording. */
export function shadcnAddCommands(url: string): { id: string; command: string }[] {
  return [
    { id: "pnpm", command: `pnpm dlx shadcn@latest add ${url}` },
    { id: "npm", command: `npx shadcn@latest add ${url}` },
    { id: "yarn", command: `yarn shadcn@latest add ${url}` },
    { id: "bun", command: `bunx --bun shadcn@latest add ${url}` },
  ];
}

/** Whether a workspace version has reached SYSTEM_VERSION, compared number by number. */
export function systemReleased(version: string): boolean {
  const have = version.split(/[.-]/).slice(0, 3).map(Number);
  const need = SYSTEM_VERSION.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const a = have[i] ?? 0;
    const b = need[i] ?? 0;
    if (a !== b) return a > b;
  }
  return true;
}

/** A file `shadcn add` writes for a template, as the detail page lists it. */
export interface RegistryWrite {
  target: string;
  role: "template" | "page" | "frame";
  /** The URL path a page opens at; a not-found page has none. */
  route?: string;
}

/** The template's own two files, then the frame it names by URL, which the CLI writes too. */
export function registryWrites(template: TemplateMeta): RegistryWrite[] {
  const page = templateUsage(template).file;
  const route = page.match(/^app\/(?:(.+)\/)?page\.tsx$/);
  return [
    { target: `templates/${template.file}`, role: "template" },
    route
      ? { target: page, role: "page", route: `/${route[1] ?? ""}` }
      : { target: page, role: "page" },
    ...(template.frame === "app"
      ? [{ target: `templates/${FRAME_FILE}`, role: "frame" as const }]
      : []),
  ];
}

/** What is left to do once a template is in: the routes it links to, and whether it holds fixture data. */
export interface TemplateNextSteps {
  /** Internal routes in order of first use; `${row.id}` reads `[id]`; home only when it is the only one. */
  routes: string[];
  fixtures: boolean;
}

/** `href="/a"`, `href: "/a"` and `` href={`/a/${row.id}`} ``; anchors, external URLs and variables are not routes. */
const ROUTE = /\bhref(?:=\{?|:\s*)(["`])(\/[^"`]*)\1/g;
/** `const ROWS = [`, `const NEXT: Next[] = [`, `const TAKEN = new Set(`: data, not a regex or a string. */
const FIXTURE = /^const [A-Z][A-Z0-9_]*\b[^=\n]*=\s*(?:\[|\{|new (?:Set|Map)\b)/m;

export function templateNextSteps(source: string): TemplateNextSteps {
  const found = [
    ...new Set(
      [...source.matchAll(ROUTE)].map((m) =>
        (m[2] as string).replace(/\$\{(?:[^}]*\.)?(\w+)\}/g, "[$1]"),
      ),
    ),
  ];
  const away = found.filter((route) => route !== "/");
  return { routes: away.length > 0 ? away : found, fixtures: FIXTURE.test(source) };
}

/** The item's `docs`, which the CLI prints after it writes the files. */
export function templateDocs(source: string): string {
  const { routes, fixtures } = templateNextSteps(source);
  const named = `${routes.slice(0, 2).join(", ")}${routes.length > 2 ? " and others" : ""}`;
  return [
    routes.length > 0
      ? `Links are plain <a href> to the kit's routes (${named}); swap them for your router's links.`
      : "",
    fixtures
      ? "The data is fixture data in the file's constants; replace it with your queries."
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** The packages a set of sources imports, minus the framework, with the system pinned. */
function dependenciesOf(sources: readonly string[]): string[] {
  const specs = [
    ...sources.flatMap((src) => [...src.matchAll(/\bfrom\s+["']([^"'./][^"']*)["']/g)]),
    ...SYSTEM_CSS.flatMap((rule) => [...rule.matchAll(/^@import "([^"]+)"$/g)]),
  ].map((m) => m[1] as string);
  const packages = new Set<string>();
  for (const spec of specs) {
    if (spec.startsWith("@/")) continue;
    const parts = spec.split("/");
    const name = spec.startsWith("@") ? `${parts[0]}/${parts[1]}` : (parts[0] as string);
    if (!FRAMEWORK.test(name)) packages.add(name);
  }
  return [...packages]
    .sort()
    .map((name) => (SYSTEM_PACKAGE.test(name) ? `${name}@^${SYSTEM_VERSION}` : name));
}

function componentFile(file: string, content: string): RegistryFile {
  const path = `templates/${file}`;
  return { path, type: "registry:component", target: path, content };
}

function css(): RegistryItem["css"] {
  return Object.fromEntries(SYSTEM_CSS.map((rule) => [rule, {}]));
}

function frameItem(sources: Readonly<Record<string, string>>): RegistryItem | null {
  const content = sources[FRAME_FILE];
  if (content === undefined) return null;
  return {
    $schema: `${SCHEMA}/registry-item.json`,
    name: FRAME_ITEM,
    type: "registry:component",
    title: "App frame",
    description:
      "The shell the app templates are shown in: workspace, navigation and plan usage on the side, search and the person on top.",
    categories: ["layout"],
    dependencies: dependenciesOf([content]),
    files: [componentFile(FRAME_FILE, content)],
    css: css(),
    docs: 'Wrap a page in <AppFrame active="..."> to mark its sidebar item. The sidebar links with plain <a href> and the search navigates with window.location.assign; swap both for your router.',
  };
}

function templateItem(
  template: TemplateMeta,
  sources: Readonly<Record<string, string>>,
  origin: string,
): RegistryItem | null {
  const content = sources[template.file];
  if (content === undefined) return null;
  const usage = templateUsage(template);
  const page: RegistryFile = {
    path: usage.file,
    type: "registry:page",
    target: usage.file,
    content: usage.code,
  };
  return {
    $schema: `${SCHEMA}/registry-item.json`,
    name: template.slug,
    type: "registry:block",
    title: template.title,
    description: template.blurb,
    categories: [template.category],
    dependencies: dependenciesOf([content, usage.code]),
    ...(template.frame === "app"
      ? { registryDependencies: [registryItemUrl(origin, FRAME_ITEM)] }
      : {}),
    files: [componentFile(template.file, content), page],
    css: css(),
    docs: templateDocs(content),
  };
}

/** One item by name, or null when the registry has no such item. */
export function registryItem(
  name: string,
  sources: Readonly<Record<string, string>>,
  origin: string,
): RegistryItem | null {
  if (name === FRAME_ITEM) return frameItem(sources);
  const template = templateBySlug(name);
  return template ? templateItem(template, sources, origin) : null;
}

/** `/r/registry.json`: every item as the CLI lists it, without the file contents. */
export function registryIndex(
  sources: Readonly<Record<string, string>>,
  origin: string,
): RegistryIndex {
  const items = registryItemNames().flatMap((name) => {
    const item = registryItem(name, sources, origin);
    if (!item) return [];
    const { $schema: _, files, ...rest } = item;
    return [{ ...rest, files: files.map(({ content: __, ...file }) => file) }];
  });
  return {
    $schema: `${SCHEMA}/registry.json`,
    name: REGISTRY_NAME,
    homepage: `${origin}/templates`,
    items,
  };
}
