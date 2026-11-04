import { brand } from "@nebutra/brand/metadata";
import type { Metadata } from "next";
import { fill } from "@/lib/i18n/format";
import { localeAlternates } from "@/lib/i18n/locale";
import { pageMessages } from "@/lib/i18n/messages";
import { HomeBody } from "../(hub)/_pages/home";

/** `/zh`: the home page in Simplified Chinese. The title is the site's name, as in English. */
export const metadata: Metadata = {
  description: fill(pageMessages("zh-CN").home.description, { brand: brand.name }),
  alternates: localeAlternates("/", "zh-CN"),
};

export default function ZhHomePage() {
  return <HomeBody locale="zh-CN" />;
}
