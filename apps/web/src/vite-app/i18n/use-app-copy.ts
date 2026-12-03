import { createTranslator } from "use-intl/core";
import { getViteTimeZone, useLocale, type ViteLocale } from "@/vite-app/next-compat/intl";
import enCopy from "./en.json";
import zhHansCopy from "./zh-Hans.json";

const COPY_CATALOGS: Record<ViteLocale, typeof enCopy> = {
  en: enCopy,
  "zh-Hans": zhHansCopy,
};

type Translator = ReturnType<typeof createTranslator>;
const cache = new Map<string, Translator>();

export function getAppCopyTranslator(locale: ViteLocale, namespace?: string): Translator {
  const key = `${locale}::${namespace ?? ""}`;
  let translator = cache.get(key);
  if (!translator) {
    translator = createTranslator({
      locale,
      messages: COPY_CATALOGS[locale],
      timeZone: getViteTimeZone(),
      getMessageFallback: ({ namespace: ns, key: k }: { namespace?: string; key: string }) =>
        ns ? `${ns}.${k}` : k,
      ...(namespace ? { namespace } : {}),
    } as unknown as Parameters<typeof createTranslator>[0]) as Translator;
    cache.set(key, translator);
  }
  return translator;
}

/**
 * Reactive EN / zh-Hans translator for the Vite product app's own scaffold UI.
 * Shares the exact reactive locale store with `next-compat/intl.ts` so a single
 * toggle switches both shared `@nebutra/i18n` messages and scaffold copy live.
 */
export function useAppCopy(namespace?: string): Translator {
  const locale = useLocale();
  return getAppCopyTranslator(locale, namespace);
}
