import type { Metadata } from "next";
import { fill } from "@/lib/i18n/format";
import { localeAlternates } from "@/lib/i18n/locale";
import { pageMessages } from "@/lib/i18n/messages";
import { SITE_NAME } from "@/lib/site";
import { DevelopBody } from "../../(hub)/_pages/develop";

const t = pageMessages("zh-CN").develop;

export const metadata: Metadata = {
  title: t.title,
  description: fill(t.description, { site: SITE_NAME }),
  alternates: localeAlternates("/develop", "zh-CN"),
};

export default function ZhDevelopPage() {
  return <DevelopBody locale="zh-CN" />;
}
