"use client";

import * as React from "react";

export type DesignLocale = "en" | "zh";

const STORAGE_KEY = "nebutra-design-locale";

interface DesignLocaleContextValue {
  locale: DesignLocale;
  isZh: boolean;
  setLocale: (next: DesignLocale) => void;
  t: <T>(en: T, zh: T) => T;
}

const DesignLocaleContext = React.createContext<DesignLocaleContextValue>({
  locale: "en",
  isZh: false,
  setLocale: () => {},
  t: (en) => en,
});

function detectInitialLocale(): DesignLocale {
  if (typeof window === "undefined") return "en";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "zh") return stored;
  } catch {
    // Storage unavailable in private contexts; fall back to navigator language.
  }
  if (typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("zh")) {
    return "zh";
  }
  return "en";
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // Always start in "en" on SSR and initial hydration pass so prerendered server
  // HTML matches 100% and unit tests see English by default.
  const [locale, setLocaleState] = React.useState<DesignLocale>("en");

  React.useEffect(() => {
    const detected = detectInitialLocale();
    setLocaleState(detected);
    document.documentElement.lang = detected === "zh" ? "zh-CN" : "en";
  }, []);

  const setLocale = React.useCallback((next: DesignLocale) => {
    setLocaleState(next);
    if (typeof document !== "undefined") {
      document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors in restricted contexts.
    }
  }, []);

  const t = React.useCallback(<T,>(en: T, zh: T): T => (locale === "zh" ? zh : en), [locale]);

  const value = React.useMemo<DesignLocaleContextValue>(
    () => ({
      locale,
      isZh: locale === "zh",
      setLocale,
      t,
    }),
    [locale, setLocale, t],
  );

  return <DesignLocaleContext.Provider value={value}>{children}</DesignLocaleContext.Provider>;
}

export function useDesignLocale(): DesignLocaleContextValue {
  return React.use(DesignLocaleContext);
}

/**
 * Tiny client text leaf so static/prerendered Server Components can render
 * bilingual copy without touching dynamic request headers or cookies.
 */
export function LocaleText({
  en,
  zh,
}: {
  en: React.ReactNode;
  zh: React.ReactNode;
}): React.ReactElement {
  const { isZh } = useDesignLocale();
  return <>{isZh ? zh : en}</>;
}
