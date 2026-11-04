import { COMPONENTS, COMPONENTS_BY_SLUG } from "@/lib/components/registry";
import { loadCatalog } from "@/lib/mcp/load";
import { componentMarkdown } from "@/lib/mcp/markdown";
import { siteUrl } from "@/lib/page-actions";

/**
 * `/components/<slug>/markdown`: a component page as Markdown, for Copy page,
 * View as Markdown, and the prompt an assistant is opened with. It is the
 * `design://components/<slug>` MCP resource, from the same catalog entry, so
 * there is one Markdown rendering of a page and not two.
 *
 * Every file is prerendered from generateStaticParams; with dynamicParams off,
 * any other slug is a 404. The handler reads no request data, which is what
 * lets the build prerender it (see `/r/[item]`).
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return COMPONENTS.map(({ slug }) => ({ slug }));
}

const NOT_FOUND = () =>
  new Response("Not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = COMPONENTS_BY_SLUG.get(slug);
  if (!entry) return NOT_FOUND();

  const catalog = await loadCatalog();
  const component = catalog.components.find((doc) => doc.slug === entry.slug);
  if (!component) return NOT_FOUND();

  return new Response(componentMarkdown(component), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      // An assistant or a browser tool may fetch it from anywhere.
      "Access-Control-Allow-Origin": "*",
      // The HTML page is the one to index; this is the same content as text.
      Link: `<${siteUrl(`/components/${entry.slug}`)}>; rel="canonical"`,
    },
  });
}
