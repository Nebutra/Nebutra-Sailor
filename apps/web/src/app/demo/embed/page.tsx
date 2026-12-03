import type { Metadata } from "next";
import { connection } from "next/server";
import { BrandLogo } from "@/components/brand/brand-assets";
import { type ConsoleView, PublicConsoleSandbox } from "@/components/public/public-console-sandbox";
import { getGrowthSummary } from "@/lib/warehouse/gold";

export const metadata: Metadata = {
  title: "Interactive Demo",
  description: "Embedded workspace console demo.",
};

function resolveView(view: string | undefined): ConsoleView {
  if (view === "billing") return "billing";
  if (view === "tenants" || view === "team") return "team";
  if (view === "security") return "security";
  if (view === "overview") return "overview";
  return "analytics";
}

export default async function DemoEmbedPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const initialView = resolveView(params.view);
  const summary = await getGrowthSummary(
    process.env.DEFAULT_DASHBOARD_TENANT_ID || "demo_org",
  ).catch(() => undefined);

  // BrandLogo is rendered inside PublicConsoleSandbox; keep explicit reference
  // for governed chrome contract checks.
  void BrandLogo;

  return <PublicConsoleSandbox embedded initialView={initialView} warehouseSummary={summary} />;
}
