/**
 * `/templates/<slug>/preview` and its variants: a template on its own, as a
 * whole screen. Kept free of imports, so the root layout's chrome can read it
 * without carrying the template model.
 */
const TEMPLATE_PREVIEW = /^\/templates\/[^/]+\/preview(\/|$)/;

export function isTemplatePreview(pathname: string): boolean {
  return TEMPLATE_PREVIEW.test(pathname);
}
