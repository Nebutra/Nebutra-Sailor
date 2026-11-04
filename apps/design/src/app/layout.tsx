import { FontFaces, fontClassName } from "@nebutra/tokens/fonts";
import { fontDisplayClassName, fontRegistryClassName } from "@nebutra/tokens/fonts/registry";
import "./globals.css";
import { brand } from "@nebutra/brand/metadata";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CommandPalette } from "@/components/command-palette";
import { DocsChrome } from "@/components/docs-chrome";
import { PageToc } from "@/components/page-toc";
import { Providers } from "@/components/providers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader, SkipLink } from "@/components/site-header";
import { MobilePageBar, SiteNav, SiteNavSheet } from "@/components/site-nav";
import { THEME_BOOT_SCRIPT } from "@/lib/boot-script";
import { fill } from "@/lib/i18n/format";
import { pageMessages } from "@/lib/i18n/messages";
import { commandEntries, navSections } from "@/lib/nav";
import { SITE_NAME, SITE_ORIGIN } from "@/lib/site";

export const metadata: Metadata = {
  // Resolves the relative canonical and hreflang URLs translated pages declare.
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: fill(pageMessages("en").home.description, { brand: brand.name }),
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const sections = navSections();
  const entries = commandEntries();

  return (
    <html
      // fontRegistryClassName defines the --font-* variables skins.css names.
      // This app IS the language switcher; without it every non-default language
      // demonstrates itself in the system font.
      className={`${fontClassName} ${fontRegistryClassName} ${fontDisplayClassName}`}
      // Every page renders `en` so none turns dynamic; on `/zh` the boot script
      // sets `zh-CN` before paint and the frame below carries it in the HTML.
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <FontFaces />
        <Providers>
          {/* The docs shell; a template preview renders without it. */}
          <DocsChrome
            skipLink={<SkipLink />}
            header={
              <SiteHeader
                menu={<SiteNavSheet sections={sections} />}
                search={<CommandPalette entries={entries} />}
              />
            }
            pageBar={<MobilePageBar sections={sections} />}
            nav={<SiteNav sections={sections} />}
            toc={<PageToc />}
            footer={<SiteFooter />}
          >
            {children}
          </DocsChrome>
        </Providers>
      </body>
    </html>
  );
}
