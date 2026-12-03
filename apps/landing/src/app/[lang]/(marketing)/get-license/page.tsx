import { pickMessages } from "@nebutra/i18n/messages";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { type Locale, routing } from "@/i18n/routing";
import { createAppSignInUrl } from "@/lib/app-url";
import { getAuth } from "@/lib/auth";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { LicenseWizard } from "./LicenseWizard";

// Under Next 16's `cacheComponents: true`, route segment `dynamic = "force-dynamic"`
// is rejected at build time. Dynamic rendering is triggered automatically because
// `getAuth()` reads cookies via `headers()`; no explicit opt-out is needed.

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ lang: locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(routing.locales, lang)) return {};
  const t = await getTranslations({ locale: lang as Locale, namespace: "getLicenseMeta" });
  return buildPageMetadata({
    title: t("title"),
    description: t("description"),
    path: "/get-license",
    locale: lang as Locale,
  });
}

async function RequireAuth({ children }: { children: React.ReactNode }) {
  const { userId } = await getAuth();
  if (!userId) {
    redirect(createAppSignInUrl("/choose-plan"));
  }
  return <>{children}</>;
}

export default async function GetLicensePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(routing.locales, lang)) return null;
  const locale = lang as Locale;
  setRequestLocale(locale);
  const messages = pickMessages(await getMessages({ locale }), ["licenseWizard"]);

  return (
    <main className="flex-1 bg-background">
      <Suspense fallback={null}>
        <RequireAuth>
          <NextIntlClientProvider locale={locale} messages={messages}>
            <LicenseWizard />
          </NextIntlClientProvider>
        </RequireAuth>
      </Suspense>
    </main>
  );
}
