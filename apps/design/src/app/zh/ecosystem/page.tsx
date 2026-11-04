import type { Metadata } from "next";
import { fill } from "@/lib/i18n/format";
import { localeAlternates } from "@/lib/i18n/locale";
import { pageMessages } from "@/lib/i18n/messages";
import { SITE_NAME } from "@/lib/site";
import { EcosystemBody } from "../../(hub)/_pages/ecosystem";

const t = pageMessages("zh-CN").ecosystem;

export const metadata: Metadata = {
  title: t.title,
  description: fill(t.description, { site: SITE_NAME }),
  alternates: localeAlternates("/ecosystem", "zh-CN"),
};

export default function ZhEcosystemPage() {
  return <EcosystemBody locale="zh-CN" />;
}
