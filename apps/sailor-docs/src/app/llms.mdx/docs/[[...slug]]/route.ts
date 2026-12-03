import { notFound } from "next/navigation";
import { getLLMText } from "@/lib/get-llm-text";
import { i18n } from "@/lib/i18n";
import { source } from "@/lib/source";

export const revalidate = false;

/**
 * Parse a markdown mirror slug into `(language, pageSlugs)`.
 *
 * Supports both:
 *  - Canonical static-export paths emitted from `page.path`, e.g.
 *    `["en", "index.mdx"]` or `["zh", "getting-started", "installation.mdx"]`
 *  - Extensionless / locale-omitted paths forwarded by server-mode rewrites,
 *    e.g. `["getting-started", "installation"]` or `["zh", "database", "rls"]`
 */
function parseMarkdownSlug(slug: string[] | undefined): { language: string; slugs: string[] } {
  const segments = [...(slug ?? [])];
  if (segments.length > 0) {
    const lastIndex = segments.length - 1;
    segments[lastIndex] = segments[lastIndex].replace(/\.mdx?$/, "");
  }

  const [first, ...rest] = segments;
  const hasLang =
    typeof first === "string" && i18n.languages.includes(first as (typeof i18n.languages)[number]);

  const language = hasLang ? first : i18n.defaultLanguage;
  const slugs = hasLang ? rest : segments;

  if (slugs.length > 0 && slugs[slugs.length - 1] === "index") {
    slugs.pop();
  }

  return { language, slugs };
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const { language, slugs } = parseMarkdownSlug(slug);
  const page = source.getPage(slugs, language);

  if (!page) notFound();

  return new Response(await getLLMText(page), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
}

/**
 * Emit one static markdown file per page at its exact `page.path` under
 * `/llms.mdx/docs/` (e.g. `en/index.mdx`, `zh/getting-started/installation.mdx`).
 *
 * Including both the leading language segment and the `.mdx` filename:
 *  1. Matches the exact URL `LLMCopyButton` and `ViewOptions` request
 *     (`${BASE_PATH}/llms.mdx/docs/${page.path}`).
 *  2. Prevents EN and ZH slugs from colliding in static export.
 *  3. Eliminates `EISDIR` collisions between `index.mdx` and sibling child
 *     pages in the same directory.
 */
export function generateStaticParams() {
  return source
    .getLanguages()
    .flatMap(({ pages }) => pages)
    .map((page) => ({
      slug: page.path.replace(/\\/g, "/").split("/"),
    }));
}
