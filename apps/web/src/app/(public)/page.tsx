import { brand } from "@nebutra/brand/metadata";
import { toContentLocale, toOpenGraphLocale } from "@nebutra/i18n/locales";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PublicConsoleSandbox } from "@/components/public/public-console-sandbox";
import { getGrowthSummary } from "@/lib/warehouse/gold";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("copy.publicConsole");
  const title = t("seoTitle", { brandName: brand.name });
  const description = t("seoDescription", { brandName: brand.name });

  return {
    title,
    description,
    robots: {
      index: true,
      follow: true,
    },
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title,
      description,
      type: "website",
      locale: toOpenGraphLocale(toContentLocale(locale)),
    },
  };
}

export default async function PublicDashboardPage() {
  const summary = await getGrowthSummary(
    process.env.DEFAULT_DASHBOARD_TENANT_ID || "demo_org",
  ).catch(() => undefined);

  return <PublicConsoleSandbox initialView="workspace" warehouseSummary={summary} />;
}
