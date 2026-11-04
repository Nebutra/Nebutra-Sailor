import type { Metadata } from "next";
import { fill } from "@/lib/i18n/format";
import { localeAlternates } from "@/lib/i18n/locale";
import { pageMessages } from "@/lib/i18n/messages";
import { SITE_NAME } from "@/lib/site";
import { DesignBody } from "../../(hub)/_pages/design";

const t = pageMessages("zh-CN").design;

export const metadata: Metadata = {
  title: t.title,
  description: fill(t.description, { site: SITE_NAME }),
  alternates: localeAlternates("/design", "zh-CN"),
};

export default function ZhDesignPage() {
  return <DesignBody locale="zh-CN" />;
}
