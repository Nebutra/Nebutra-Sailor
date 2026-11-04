import { entryHref } from "./showcase";
import {
  FRAME_FILE,
  TEMPLATES_DIR,
  type TemplateMeta,
  templateCategory,
  templateFiles,
  templateUsage,
} from "./templates";
import {
  type RegistryWrite,
  registryItemUrl,
  registryWrites,
  SYSTEM_VERSION,
  templateDocs,
} from "./templates-registry";

/**
 * A template's detail page as Markdown, for its page actions: Copy page, View
 * as Markdown, and the URL an assistant is pointed at.
 *
 * Composed from what the page itself renders from — the model, the registry
 * item's URL and writes, the next steps the CLI prints, and the bundled
 * sources — so the two cannot say different things. Server-only by use: the
 * caller passes the sources and whether the release is on npm.
 */

/** What a file `shadcn add` writes is, in the reader's terms; the detail page shows the same words. */
export function templateWriteLabel(write: RegistryWrite): string {
  if (write.role === "template") return "The template";
  if (write.role === "frame") return "The app frame, shared by the app templates";
  return write.route ? `Its route, ${write.route}` : "The not-found page, for any unknown URL";
}

/** A fence one backtick longer than the longest run in the code, so the code cannot close it. */
function fence(code: string, lang: string): string {
  const longest = Math.max(0, ...[...code.matchAll(/`+/g)].map((match) => match[0].length));
  const ticks = "`".repeat(Math.max(3, longest + 1));
  return `${ticks}${lang}\n${code.replace(/\n+$/u, "")}\n${ticks}`;
}

export function templateMarkdown(
  template: TemplateMeta,
  {
    origin,
    sources,
    released,
  }: {
    origin: string;
    /** File name → source, as bundled in templates-source.generated.json. */
    sources: Readonly<Record<string, string>>;
    /** Whether the workspace @nebutra/ui has reached SYSTEM_VERSION (`systemReleased`). */
    released: boolean;
  },
): string {
  const files = templateFiles(template).map((name) => {
    const code = sources[name];
    if (code === undefined) {
      throw new Error(`[apps/design/templates-markdown] no source for "${name}"`);
    }
    return { name, code };
  });
  const usage = templateUsage(template);
  const category = templateCategory(template.category);
  const docs = templateDocs(sources[template.file] ?? "");
  const out: string[] = [];

  out.push(`# ${template.title} template`, "", template.blurb, "");
  if (category) out.push(`- Category: ${category.title}`);
  out.push(
    `- Page: [${origin}/templates/${template.slug}](${origin}/templates/${template.slug})`,
    `- Live preview: [${origin}/templates/${template.slug}/preview](${origin}/templates/${template.slug}/preview)`,
    "",
  );

  out.push("## Use it", "");
  out.push(
    "One command writes the template into a Next.js App Router project that has a `components.json`, with the packages and styles it needs:",
    "",
    fence(`npx shadcn@latest add ${registryItemUrl(origin, template.slug)}`, "sh"),
    "",
    "It writes these files, under `src/` when the project has one:",
    "",
  );
  for (const write of registryWrites(template)) {
    out.push(`- \`${write.target}\`: ${templateWriteLabel(write)}`);
  }
  out.push("");
  if (!released) {
    const minor = SYSTEM_VERSION.split(".").slice(0, 2).join(".");
    out.push(
      `The templates are written against @nebutra/ui ${minor}, the next release. Until it is on npm the command stops at the install step.`,
      "",
    );
  }

  out.push("### By hand", "");
  out.push(
    "1. Install the packages: `pnpm add @nebutra/ui @nebutra/icons`.",
    '2. Import the styles once, at the root, in place of `@import "tailwindcss"`: `@import "@nebutra/ui/styles.css";`.',
    `3. Put ${files.map((file) => `\`${file.name}\``).join(" and ")} in \`${TEMPLATES_DIR}/\`. They import only the system and React.`,
    `4. Mount it at a route, in \`${usage.file}\`:`,
    "",
    fence(usage.code, "tsx"),
    "",
  );
  if (docs) out.push(docs, "");

  out.push("## Built from", "");
  for (const use of template.uses) {
    const href = entryHref(use.id);
    out.push(href ? `- [${use.name}](${origin}${href})` : `- ${use.name}`);
  }
  out.push("");

  out.push("## Code", "");
  for (const file of files) {
    out.push(`### ${file.name}`, "", fence(file.code, "tsx"), "");
  }

  return out.join("\n");
}

export interface TemplateEditFile {
  label: string;
  /** Repo-relative path. */
  path: string;
}

const APP_DIR = "apps/design";

/** The files a template page is built from, minus any `exists` says is missing, so the menu never links to a 404. */
export function templateEditFiles(
  template: TemplateMeta,
  exists: (path: string) => boolean,
): TemplateEditFile[] {
  const files: TemplateEditFile[] = [
    { label: "The template", path: `${APP_DIR}/${TEMPLATES_DIR}/${template.file}` },
    ...(template.frame === "app"
      ? [{ label: "The app frame", path: `${APP_DIR}/${TEMPLATES_DIR}/${FRAME_FILE}` }]
      : []),
    { label: "Title, blurb and components", path: `${APP_DIR}/src/lib/templates.ts` },
  ];
  return files.filter((file) => exists(file.path));
}
