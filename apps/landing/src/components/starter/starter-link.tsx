import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { PRESET_PREVIEW } from "@/lib/preset-preview-flag";
import { appHref } from "./starter-copy";

/**
 * A link from src/content/site.ts: a site path goes through the locale-aware
 * router, a product-app path ("app:/…") goes to the product app — or, on the
 * live preset-preview demonstration build, to the interactive /app sandbox.
 */
export function StarterLink({
  href,
  ...props
}: Omit<ComponentProps<"a">, "href"> & { href: string }) {
  if (PRESET_PREVIEW && href.startsWith("app:")) {
    return <Link href="/app" {...props} />;
  }
  const app = appHref(href);
  if (app) return <a href={app} {...props} />;
  return <Link href={href} {...props} />;
}
