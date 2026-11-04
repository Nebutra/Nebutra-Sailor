import { siteUrl } from "@/lib/page-actions";
import { SITE_ORIGIN } from "@/lib/site";
import { workspacePackage } from "@/lib/site-stats";
import { TEMPLATES, templateBySlug } from "@/lib/templates";
import { templateMarkdown } from "@/lib/templates-markdown";
import { systemReleased } from "@/lib/templates-registry";
import TEMPLATE_SOURCES from "@/lib/templates-source.generated.json";

/**
 * `/templates/<slug>/markdown`: a template page as Markdown, for its page
 * actions. Prerendered for every template; any other slug is a 404, as on
 * `/components/<slug>/markdown`.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return TEMPLATES.map(({ slug }) => ({ slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const template = templateBySlug(slug);
  if (!template) {
    return new Response("Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const markdown = templateMarkdown(template, {
    origin: SITE_ORIGIN,
    sources: TEMPLATE_SOURCES,
    released: systemReleased(workspacePackage("packages/design/ui").version),
  });
  return new Response(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "Access-Control-Allow-Origin": "*",
      Link: `<${siteUrl(`/templates/${template.slug}`)}>; rel="canonical"`,
    },
  });
}
