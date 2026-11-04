import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_NAME } from "@/lib/site";
import { defaultVariant, frameLinks, TEMPLATES, templateBySlug } from "@/lib/templates";
import { TemplateCanvas } from "../../_components/template-canvas";
import { TemplatePreview } from "../../_components/template-preview";

// Only the templates in the model exist; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return TEMPLATES.map((template) => ({ slug: template.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const template = templateBySlug(slug);
  return {
    title: `${template?.title ?? "Template"} preview — ${SITE_NAME}`,
    // A full-bleed render for frames and new tabs; the detail page is the one to index.
    robots: { index: false, follow: false },
  };
}

export default async function TemplatePreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const template = templateBySlug(slug);
  if (!template) notFound();

  return (
    <TemplateCanvas>
      <TemplatePreview
        frame={template.frame}
        links={frameLinks()}
        section={template.section}
        slug={template.slug}
        variant={defaultVariant(template)}
      />
    </TemplateCanvas>
  );
}
