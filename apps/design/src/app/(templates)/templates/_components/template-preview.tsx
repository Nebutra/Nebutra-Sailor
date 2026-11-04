"use client";

import { useEffect, useState } from "react";
import type { TemplateMeta } from "@/lib/templates";
import { TEMPLATE_LOADERS, type TemplateComponent } from "@/lib/templates-loaders";
import { AppFrame } from "@/templates/app-frame";

/**
 * Loads one template's chunk and renders it, inside the app frame when the
 * template lives in an app. Nothing renders until the chunk arrives; the
 * canvas cover stands in for it.
 */
export function TemplatePreview({
  slug,
  variant,
  frame,
  section,
  links,
}: {
  slug: string;
  variant: string | undefined;
  frame: TemplateMeta["frame"];
  section: TemplateMeta["section"];
  links: Readonly<Record<string, string>>;
}) {
  const [Template, setTemplate] = useState<TemplateComponent | null>(null);

  useEffect(() => {
    let live = true;
    TEMPLATE_LOADERS[slug]?.().then((component) => {
      if (live) setTemplate(() => component);
    });
    return () => {
      live = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!Template) return;
    // A hook for screenshot runs and the viewer: the template has painted.
    document.documentElement.dataset.templateReady = slug;
    return () => {
      delete document.documentElement.dataset.templateReady;
    };
  }, [Template, slug]);

  if (!Template) return null;
  const page = <Template variant={variant} />;
  return frame === "app" ? (
    <AppFrame active={section} links={links}>
      {page}
    </AppFrame>
  ) : (
    page
  );
}
