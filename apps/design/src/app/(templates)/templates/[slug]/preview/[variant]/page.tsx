import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_NAME } from "@/lib/site";
import { frameLinks, templateBySlug, templateVariantParams } from "@/lib/templates";
import { TemplateCanvas } from "../../../_components/template-canvas";
import { TemplatePreview } from "../../../_components/template-preview";

// The default variant lives at /preview; only the others get a segment.
export const dynamicParams = false;

export function generateStaticParams() {
  return templateVariantParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; variant: string }>;
}): Promise<Metadata> {
  const { slug, variant } = await params;
  const template = templateBySlug(slug);
  const label = template?.variants?.find((v) => v.id === variant)?.label ?? variant;
  return {
    title: `${template?.title ?? "Template"}, ${label} preview — ${SITE_NAME}`,
    robots: { index: false, follow: false },
  };
}

export default async function TemplateVariantPreviewPage({
  params,
}: {
  params: Promise<{ slug: string; variant: string }>;
}) {
  const { slug, variant } = await params;
  const template = templateBySlug(slug);
  const known = templateVariantParams().some((p) => p.slug === slug && p.variant === variant);
  if (!template || !known) notFound();

  return (
    <TemplateCanvas>
      <TemplatePreview
        frame={template.frame}
        links={frameLinks()}
        section={template.section}
        slug={template.slug}
        variant={variant}
      />
    </TemplateCanvas>
  );
}
