// Decoupled nav logo: VI color mark (light) / mono mark (dark) + independent wordmark.

import { LogomarkSVG, WordmarkEnSVG } from "@nebutra/brand";
import logoColorMark from "@nebutra/brand/assets/logo/logo-app.svg";
import { brand } from "@nebutra/brand/metadata";
import { FontFaces, fontClassName } from "@nebutra/tokens/fonts";
import type * as PageTree from "fumadocs-core/page-tree";
import { I18nProvider } from "fumadocs-ui/contexts/i18n";
import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AskAiWidget } from "@/components/ask-ai-widget";
import { CjkSearchDialog } from "@/components/cjk-search-dialog";
import { htmlLangForLanguage, i18n } from "@/lib/i18n";
import { source } from "@/lib/source";
import "../globals.css";

/**
 * Home link for a language: the zone root when the locale is hidden from URLs,
 * the prefixed root otherwise.
 */
function zoneRootPath(lang: string): string {
  return i18n.hideLocale === "default-locale" && lang === i18n.defaultLanguage ? "/" : `/${lang}`;
}

const logoColorMarkSrc =
  typeof logoColorMark === "string" ? logoColorMark : (logoColorMark as { src: string }).src;

// Fonts: `fontClassName` + <FontFaces /> from @nebutra/tokens/fonts — the one
// loader every app uses (Geist, Geist Mono, DM Sans headings, MiSans for CJK).

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_DOCS_ORIGIN_URL || "https://nebutra.com/docs"),
  title: {
    default: "Nebutra Sailor Docs",
    template: "%s | Nebutra Sailor Docs",
  },
  description:
    "Product documentation for Nebutra Sailor. Skip to production: the open-source (Apache-2.0) production layer for agent-built software.",
};

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;

  const pageTree = source.pageTree[lang as keyof typeof source.pageTree] as
    | PageTree.Root
    | undefined;

  if (!pageTree) {
    notFound();
  }

  return (
    <html lang={htmlLangForLanguage(lang)} className={`${fontClassName}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <FontFaces />

        <RootProvider
          search={{
            // fumadocs-ui's DefaultSearchDialog hardcodes
            // `useDocsSearch({ type: "static", from: api, locale, tag })`,
            // which reconstructs the client with `oramaStaticClient`'s
            // default `initOrama` — `create({ language: locale })`. Orama's
            // built-in tokenizer has no "zh" entry, and `create()` THROWS
            // for an unsupported language (verified locally: the search
            // dialog was entirely broken on /zh/* pages, not just lower
            // quality). CjkSearchDialog reconstructs the same custom
            // tokenizer the server used to export the index
            // (src/app/api/search/route.ts's `localeMap`) — see its own doc
            // comment.
            SearchDialog: CjkSearchDialog,
          }}
        >
          <I18nProvider
            locale={lang}
            translations={i18n.translations[lang as keyof typeof i18n.translations]}
            locales={[
              {
                name: "English",
                locale: "en",
              },
              {
                name: "中文",
                locale: "zh",
              },
            ]}
          >
            <DocsLayout
              tree={pageTree}
              nav={{
                title: (
                  <div className="flex items-center gap-2">
                    {/*
                      图形 / 文字解耦 (VI):
                      - Mark: logo-color.svg multi-path VI color (light) | LogomarkSVG mono white (dark)
                      - Wordmark: WordmarkEnSVG currentColor — independent of mark fills
                      Never one baked horizontal SVG that locks mark+wordmark together.
                    */}
                    <span className="inline-flex h-6 items-center gap-2">
                      <Image
                        src={logoColorMarkSrc}
                        alt=""
                        width={26}
                        height={24}
                        className="h-6 w-auto dark:hidden"
                        priority
                        unoptimized
                        aria-hidden
                      />
                      <LogomarkSVG
                        width={24}
                        height={24}
                        aria-label="Nebutra"
                        // allow-palette: mono VI mark is fixed white ink on the dark-mode chrome, not theme-restylable
                        className="hidden h-6 w-6 shrink-0 !text-white dark:block"
                      />
                      <WordmarkEnSVG
                        width={100}
                        height={18}
                        // allow-palette: wordmark ink matches the fixed mono mark above in dark mode
                        className="h-[1.125rem] w-auto !text-neutral-12 dark:!text-white"
                        aria-label={`${brand.name} Sailor Docs`}
                      />
                    </span>
                  </div>
                ),
                // The zone root, not `/${lang}`: `i18n.hideLocale` keeps the
                // default language out of URLs, so a wordmark linking to `/en`
                // put a link on every page that the middleware answers with a
                // 307 back to where it already is. Other languages keep their
                // prefix because theirs is the canonical shape.
                url: zoneRootPath(lang),
                transparentMode: "top",
              }}
              i18n={true}
              githubUrl="https://github.com/Nebutra/Nebutra-Sailor"
            >
              {children}
            </DocsLayout>
          </I18nProvider>
        </RootProvider>
        <AskAiWidget lang={lang} />
      </body>
    </html>
  );
}
