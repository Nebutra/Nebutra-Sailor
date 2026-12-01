"use client";

import { ThemeProvider } from "@nebutra/tokens";
import type { ReactNode } from "react";
import { LocaleProvider } from "@/components/locale-provider";

/**
 * Light / dark and EN / 中文 for the whole site, from the one provider every Nebutra app uses.
 *
 * The site skins itself with the design-language switcher; light/dark and bilingual CJK/Latin
 * rendering are sibling axes of the same live demonstration.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange enableSystem>
      <LocaleProvider>{children}</LocaleProvider>
    </ThemeProvider>
  );
}
