import { brand } from "@nebutra/brand/metadata";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { StarterAppWorkspace } from "@/components/starter/starter-app-workspace";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { unpublishedSet } from "@/lib/seo/site-routes";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const t = await getTranslations({ locale: lang, namespace: "site.appDemo" });
  return buildPageMetadata({
    title: `${brand.name} — ${t("pageTitle")}`,
    description: t("pageDescription"),
    path: "/app",
    locale: lang as Locale,
    publishedIn: unpublishedSet("/app"),
  });
}

/**
 * Interactive full-viewport product console served on the starter demonstration
 * site so visitors can experience every design language inside a real app shell.
 */
export default async function StarterAppPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  setRequestLocale(lang);
  return <StarterAppWorkspace brandName={brand.name} />;
}
