/**
 * `next-intl` for the Vite product app (vite.config.ts aliases the bare
 * specifier here).
 *
 * Serves `t()`, `t.raw()`, `t.rich()`, `t.markup()`, `t.has()`, `useLocale()`,
 * `useFormatter()`, `useTimeZone()`, and `useMessages()` over the shared
 * English and Simplified Chinese (`zh-Hans`) catalogs.
 *
 * Initial locale precedence:
 *   1. Saved user choice (`localStorage["nebutra-locale"]` or `NEXT_LOCALE` cookie)
 *   2. `NEBUTRA_LOCALE=cn` (inlined as `process.env.NEXT_PUBLIC_NEBUTRA_LOCALE`)
 *   3. Browser language (`zh*` → `zh-Hans`)
 *   4. `"en"`
 */
import { setLocaleCookie } from "@nebutra/i18n/cookies";
import enMessages from "@nebutra/i18n/locales/en.json";
import { mergeMessages } from "@nebutra/i18n/messages";
import { type ReactNode, useSyncExternalStore } from "react";
import { createFormatter, createTranslator } from "use-intl/core";
import zhHansOverlay from "../../../../../packages/platform/i18n/locales/zh-Hans.json";

export type ViteLocale = "en" | "zh-Hans";

const STORAGE_KEY = "nebutra-locale";
const COOKIE_NAME = "NEXT_LOCALE";

const zhHansMessages = mergeMessages(
  enMessages as Record<string, unknown>,
  zhHansOverlay as Record<string, unknown>,
);

const CATALOGS: Record<ViteLocale, Record<string, unknown>> = {
  en: enMessages as Record<string, unknown>,
  "zh-Hans": zhHansMessages,
};

function parseLocale(raw: string | null | undefined): ViteLocale | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "en" || normalized.startsWith("en-")) return "en";
  if (normalized === "cn" || normalized === "zh" || normalized.startsWith("zh-")) return "zh-Hans";
  return null;
}

function readLocaleCookie(): ViteLocale | null {
  if (typeof document === "undefined") return null;
  const entry = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  if (!entry) return null;
  return parseLocale(decodeURIComponent(entry.slice(COOKIE_NAME.length + 1)));
}

function readStoredLocale(): ViteLocale | null {
  if (typeof window !== "undefined") {
    try {
      const fromStorage = parseLocale(window.localStorage.getItem(STORAGE_KEY));
      if (fromStorage) return fromStorage;
    } catch {
      // storage blocked
    }
  }
  return readLocaleCookie();
}

function readEnvDefaultLocale(): ViteLocale | null {
  try {
    const envLocale = process.env.NEXT_PUBLIC_NEBUTRA_LOCALE;
    if (envLocale) return parseLocale(envLocale);
  } catch {
    // no process global
  }
  return null;
}

function readBrowserLocale(): ViteLocale | null {
  if (typeof window === "undefined" || typeof navigator === "undefined") return null;
  return parseLocale(navigator.language);
}

export function resolveInitialViteLocale(): ViteLocale {
  return readStoredLocale() ?? readEnvDefaultLocale() ?? readBrowserLocale() ?? "en";
}

function resolveTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

const TIME_ZONE = resolveTimeZone();

type Listener = () => void;
const listeners = new Set<Listener>();
let activeLocale: ViteLocale = resolveInitialViteLocale();

function syncDocumentLang(locale: ViteLocale): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
  }
}

syncDocumentLang(activeLocale);

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ViteLocale {
  return activeLocale;
}

function getServerSnapshot(): ViteLocale {
  return activeLocale;
}

export function getViteLocale(): ViteLocale {
  return activeLocale;
}

export function setViteLocale(next: ViteLocale): void {
  if (next === activeLocale) return;
  activeLocale = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage blocked
    }
  }
  if (typeof document !== "undefined") {
    setLocaleCookie(next);
  }
  syncDocumentLang(next);
  for (const listener of listeners) listener();
}

export function toggleViteLocale(): void {
  setViteLocale(activeLocale === "zh-Hans" ? "en" : "zh-Hans");
}

type Translator = ReturnType<typeof createTranslator>;
type Formatter = ReturnType<typeof createFormatter>;

const translators = new Map<string, Translator>();
const formatters = new Map<ViteLocale, Formatter>();

/** One translator per (locale, namespace), so the returned function stays stable across renders. */
function translatorFor(locale: ViteLocale, namespace: string | undefined): Translator {
  const cacheKey = `${locale}::${namespace ?? ""}`;
  let translator = translators.get(cacheKey);
  if (!translator) {
    translator = createTranslator({
      locale,
      messages: CATALOGS[locale],
      timeZone: TIME_ZONE,
      // A missing message renders its key path — visible, never a crash.
      getMessageFallback: ({ namespace: ns, key }: { namespace?: string; key: string }) =>
        ns ? `${ns}.${key}` : key,
      // `namespace` is a dotted runtime string; the typed overloads expect a literal.
      ...(namespace ? { namespace } : {}),
    } as unknown as Parameters<typeof createTranslator>[0]) as Translator;
    translators.set(cacheKey, translator);
  }
  return translator;
}

function formatterFor(locale: ViteLocale): Formatter {
  let fmt = formatters.get(locale);
  if (!fmt) {
    fmt = createFormatter({ locale, timeZone: TIME_ZONE });
    formatters.set(locale, fmt);
  }
  return fmt;
}

export function useLocale(): ViteLocale {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useTranslations(namespace?: string) {
  const locale = useLocale();
  return translatorFor(locale, namespace);
}

export function useFormatter() {
  const locale = useLocale();
  return formatterFor(locale);
}

export function getViteTimeZone(): string {
  return TIME_ZONE;
}

export function useTimeZone() {
  return TIME_ZONE;
}

export function useMessages() {
  const locale = useLocale();
  return CATALOGS[locale];
}

/** Pass-through provider for components shared with Next.js builds. */
export function NextIntlClientProvider({ children }: { children?: ReactNode }) {
  return children ?? null;
}
