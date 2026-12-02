"use client";

import { ThemeProvider, useTheme } from "@nebutra/tokens";
import { Toaster, TooltipProvider } from "@nebutra/ui/primitives";
import type { ReactNode } from "react";
import { LocaleProvider } from "@/components/locale-provider";

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return <Toaster theme={resolvedTheme === "dark" ? "dark" : "light"} />;
}

/**
 * Light / dark, EN / 中文, tooltip delay, and global viewport Toaster for the whole site.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange enableSystem>
      <TooltipProvider delayDuration={200}>
        <LocaleProvider>
          {children}
          <ThemedToaster />
        </LocaleProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
