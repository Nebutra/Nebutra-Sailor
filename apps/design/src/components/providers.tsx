"use client";

import { ThemeProvider } from "@nebutra/tokens";
import { ConfigProvider, enUS, zhCN } from "@nebutra/ui/config";
import type { ReactNode } from "react";
import { useDocumentDirection } from "@/components/site-nav";
import { useSiteLocale } from "@/lib/i18n/use-site-locale";

/** The component languages the site ships. A string, so a server layout can pass it. */
export type SiteLocale = "en-US" | "zh-CN";

const LOCALE_PACKS = { "en-US": enUS, "zh-CN": zhCN } as const;

/**
 * Light / dark for the whole site, from the one provider every Nebutra app uses.
 *
 * The site skins itself with the design-language switcher; light and dark is the
 * second axis of the same demonstration, so it is a first-class preference here
 * rather than something only the component pages could flip.
 *
 * `ConfigProvider` gives every @nebutra/ui component the reading direction the header's
 * direction toggle sets on `<html>`, so keyboard and slider maths mirror with the layout, and
 * the language of the strings the components render on their own. That follows the URL, like
 * the shell: Chinese under `/zh`, English elsewhere. The root layout is the only place that
 * wraps the header and footer too, and a server layout cannot know the path without going
 * dynamic, so the path is read here. `locale` pins a language regardless of the URL.
 */
export function Providers({ children, locale }: { children: ReactNode; locale?: SiteLocale }) {
  const [direction] = useDocumentDirection();
  const pageLocale: SiteLocale = useSiteLocale() === "zh-CN" ? "zh-CN" : "en-US";
  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange enableSystem>
      <ConfigProvider direction={direction} locale={LOCALE_PACKS[locale ?? pageLocale]}>
        {children}
      </ConfigProvider>
    </ThemeProvider>
  );
}
