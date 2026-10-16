// @microcopy-exempt: test-only translation fixture mirrors catalog copy for Vitest assertions.

import { brand } from "@nebutra/brand/metadata";
import type { ReactNode } from "react";
import { vi } from "vitest";
import enCatalog from "../../../../packages/platform/i18n/locales/en.json";
import { injectMessageVars } from "../../../../packages/platform/i18n/src/messages";

type TranslationValues = Record<string, string | number | Date | null | undefined>;

const TRANSLATIONS: Record<string, string> = {
  "startupOs.emptyState.apiKeys": "No keys yet.",
  "startupOs.emptyState.apiKeysCta": "Create your first key",
  "startupOs.emptyState.webhookEndpoints": "Add an endpoint above to start receiving events.",
  "startupOs.errors.loadWebhookDeliveries": "Deliveries could not be loaded.",
  "startupOs.errors.loadWebhookEndpoints": "Endpoints could not be loaded.",
  "startupOs.errors.replayWebhookDelivery": "Replay did not go through.",
  "startupOs.fileTree.empty": "This project has no files yet.",
};

/**
 * The real English catalog, so a test asserts the copy a user reads. A key the
 * catalog lacks falls back to the fixtures above, then to its own path.
 */
// As the request config serves it: `{brandName}` is this deployment's name.
const catalog = injectMessageVars(enCatalog, { brandName: brand.name });
const { createTranslator } = await vi.importActual<typeof import("next-intl")>("next-intl");
const translateEnglish = createTranslator({
  locale: "en",
  messages: catalog,
  onError: () => {},
  getMessageFallback: ({ namespace, key }) => (namespace ? `${namespace}.${key}` : key),
});

function formatKey(namespace: string | undefined, key: string, values?: TranslationValues) {
  const label = namespace ? `${namespace}.${key}` : key;
  const fromCatalog = translateEnglish(label as never, values as never) as string;
  if (fromCatalog !== label) return fromCatalog;
  const translated = TRANSLATIONS[label] ?? label;
  if (!values) {
    return translated;
  }

  return Object.entries(values).reduce(
    (current, [name, value]) => current.replaceAll(`{${name}}`, String(value ?? "")),
    translated,
  );
}

/**
 * next-intl's translator is a function with methods. The mock carries the same
 * methods (backed by the real English catalog), so a component that calls
 * `t.raw()` or `t.rich()` is exercised here instead of crashing only at runtime.
 */
function mockTranslator(namespace?: string) {
  const path = (key: string) => (namespace ? `${namespace}.${key}` : key);
  const t = (key: string, values?: TranslationValues) => formatKey(namespace, key, values);
  return Object.assign(t, {
    raw: (key: string) => translateEnglish.raw(path(key) as never),
    rich: (key: string, values?: Record<string, unknown>) =>
      translateEnglish.rich(path(key) as never, values as never),
    markup: (key: string, values?: Record<string, unknown>) =>
      translateEnglish.markup(path(key) as never, values as never),
    has: (key: string) => translateEnglish.has(path(key) as never),
  });
}

vi.mock("next-intl", () => ({
  NextIntlClientProvider: ({ children }: { children: ReactNode }) => children,
  useFormatter: () => ({
    dateTime: (value: Date | number | string) => new Date(value).toLocaleString(),
    number: (value: number, options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat("en", options).format(value),
    relativeTime: (value: number, unit: Intl.RelativeTimeFormatUnit = "second") =>
      new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(value, unit),
  }),
  useLocale: () => "en",
  useTranslations: (namespace?: string) => mockTranslator(namespace),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: (href: string) => {
    throw new Error(`NEXT_REDIRECT:${href}`);
  },
  usePathname: () => globalThis.location?.pathname ?? "/",
  useRouter: () => ({
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn().mockResolvedValue(undefined),
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(globalThis.location?.search ?? ""),
}));
