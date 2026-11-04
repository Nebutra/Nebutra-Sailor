/**
 * Which language a URL is in, and the URL of the same page in the other one.
 *
 * English stays where it always was; Simplified Chinese lives under `/zh`. The
 * URL is the whole state: nothing is stored, no header or cookie is read, so
 * every page stays static and a shared link opens in the language it was
 * copied in.
 *
 * The site is translated page by page. `TRANSLATED_PATHS` lists the English
 * paths that have a Chinese twin under `app/zh/`; a link from a Chinese page
 * to anything else stays on the English URL and is marked as English, rather
 * than 404ing or pretending to be translated. Translating a page means adding
 * its route under `app/zh/` and its path here; a test holds the two together.
 *
 * Kept free of imports: the boot script, the nav groups and client components
 * all read it.
 */

export type Locale = "en" | "zh-CN";

export interface LocaleMeta {
  id: Locale;
  /** URL prefix; English has none. */
  prefix: string;
  /** Its own name for itself, which is how a language menu lists it. */
  name: string;
  /** The short form on the trigger. */
  short: string;
}

export const LOCALES: readonly LocaleMeta[] = [
  { id: "en", prefix: "", name: "English", short: "EN" },
  { id: "zh-CN", prefix: "/zh", name: "简体中文", short: "中文" },
];

export const DEFAULT_LOCALE: Locale = "en";

/** The Chinese URL prefix, shared with the boot script that sets `<html lang>`. */
export const ZH_PREFIX = "/zh";

/** English paths with a Chinese version under `/zh`. */
export const TRANSLATED_PATHS: readonly string[] = ["/", "/design", "/develop", "/ecosystem"];

const TRANSLATED = new Set(TRANSLATED_PATHS);

/** Path without query, hash or trailing slash; the root stays "/". */
function pathOnly(href: string): string {
  return (href.split(/[?#]/)[0] ?? "").replace(/\/+$/, "") || "/";
}

function isZhPath(path: string): boolean {
  return path === ZH_PREFIX || path.startsWith(`${ZH_PREFIX}/`);
}

export function localeFromPath(pathname: string): Locale {
  return isZhPath(pathOnly(pathname)) ? "zh-CN" : "en";
}

/** The English path of a URL in any language: "/zh/design" → "/design". */
export function stripLocale(pathname: string): string {
  const path = pathOnly(pathname);
  if (!isZhPath(path)) return path;
  return path.slice(ZH_PREFIX.length) || "/";
}

export function isTranslated(pathname: string): boolean {
  return TRANSLATED.has(stripLocale(pathname));
}

/** A same-site page path: not a file, not another origin. */
function isPagePath(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  return !/\.[a-z0-9]+$/i.test(pathOnly(href));
}

/**
 * The URL to link to from a page in `locale`. A translated page gets its
 * localized URL; anything else keeps its English one. Query and hash survive.
 */
export function localizePath(href: string, locale: Locale): string {
  if (!isPagePath(href)) return href;
  const suffix = href.slice(href.search(/[?#]|$/));
  const base = stripLocale(href);
  if (locale === "en" || !TRANSLATED.has(base)) return `${base}${suffix}`;
  const prefix = LOCALES.find((entry) => entry.id === locale)?.prefix ?? "";
  return `${prefix}${base === "/" ? "" : base}${suffix}`;
}

/**
 * Whether a link from a page in `locale` lands on an English page: a page of
 * this site with no version in that language. Such a link carries the English
 * marker and `hrefLang="en"`; a file or another site does not.
 */
export function linksToEnglish(href: string, locale: Locale): boolean {
  return locale !== DEFAULT_LOCALE && isPagePath(href) && !TRANSLATED.has(stripLocale(href));
}

/**
 * Where the language switcher goes from `pathname`: the same page in `target`
 * when it exists there, otherwise that language's home page.
 */
export function counterpart(pathname: string, target: Locale): string {
  if (localeFromPath(pathname) === target) return pathOnly(pathname);
  const base = stripLocale(pathname);
  return TRANSLATED.has(base) ? localizePath(base, target) : localizePath("/", target);
}

/**
 * `metadata.alternates` for a translated page: canonical at itself, hreflang
 * for each version, English as the default. Relative, resolved against the
 * root layout's `metadataBase`.
 */
export function localeAlternates(path: string, locale: Locale) {
  if (!TRANSLATED.has(path)) throw new Error(`[apps/design] "${path}" is not translated`);
  const languages: Record<string, string> = Object.fromEntries(
    LOCALES.map((entry) => [entry.id, localizePath(path, entry.id)]),
  );
  languages["x-default"] = localizePath(path, DEFAULT_LOCALE);
  return { canonical: localizePath(path, locale), languages };
}
