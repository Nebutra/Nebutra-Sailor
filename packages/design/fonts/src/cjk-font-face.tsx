/**
 * MiSans @font-face, rendered at request time rather than shipped as CSS.
 *
 * The MiSans licence forbids distributing the font on its own and this
 * repository is public, so the subsets live in the deployment's public asset
 * bucket and only their keys are committed (../generated/index.ts). A static
 * stylesheet would have to spell out a host, and the host differs per
 * deployment: Nebutra's CDN for Nebutra, the scaffold's own for a template
 * user. publicAssetUrl() resolves it the way it resolves every other public
 * asset — NEXT_PUBLIC_R2_PUBLIC_URL, then R2_PUBLIC_URL, then the brand's cdn
 * origin.
 *
 * Before the subsets have been uploaded (a fresh scaffold, `pnpm subset:cjk
 * --upload` not yet run) the requests 404 and the token stacks fall through to
 * PingFang / YaHei. That is the intended degraded state, not an error.
 */

import { publicAssetUrl } from "@nebutra/brand/metadata-helpers";
import { MISANS_FAMILY, MISANS_FILES, MISANS_UNICODE_RANGE } from "../generated/index";

/** One @font-face per weight, CJK-only unicode-range, `swap` so text is never invisible. */
export function misansFontFaceCss(origin?: string): string {
  return MISANS_FILES.map(
    (face) =>
      `@font-face{font-family:"${MISANS_FAMILY}";font-style:normal;font-weight:${face.weight};` +
      `font-display:swap;src:url("${publicAssetUrl(face.key, origin)}") format("woff2");` +
      `unicode-range:${MISANS_UNICODE_RANGE}}`,
  ).join("\n");
}

/**
 * In development, with no asset bucket named, the faces would load from the
 * brand's production CDN — which does not answer a localhost origin (CORS)
 * and, in a fresh scaffold, does not exist yet. Every CJK page then logs a
 * failed font request on each load. Leave the faces out there: the token
 * stacks fall through to PingFang / YaHei, exactly as when a request fails.
 */
export function shouldServeCjkFaces(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (env.NODE_ENV !== "development") return true;
  return Boolean(env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim() || env.R2_PUBLIC_URL?.trim());
}

export interface CjkFontFaceProps {
  /** Asset origin override; defaults to the publicAssetUrl() resolution. */
  origin?: string;
  /**
   * CSP nonce, for apps whose style-src allows inline styles only by nonce
   * (apps/web). Without it the whole @font-face block is refused. The page's
   * font-src must also allow publicAssetOrigin().
   */
  nonce?: string;
}

/**
 * Render once in each root layout, next to `cjkFontClassName` on <html>.
 * React 19 hoists a `<style>` carrying `href` + `precedence` into <head> and
 * dedupes it by `href`, so rendering it twice costs nothing.
 */
export function CjkFontFace({ origin, nonce }: CjkFontFaceProps) {
  if (!origin && !shouldServeCjkFaces()) return null;
  return (
    <style href="nebutra-misans" precedence="default" nonce={nonce || undefined}>
      {misansFontFaceCss(origin)}
    </style>
  );
}
