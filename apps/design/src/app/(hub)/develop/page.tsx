import type { Metadata } from "next";
import { fill } from "@/lib/i18n/format";
import { localeAlternates } from "@/lib/i18n/locale";
import { pageMessages } from "@/lib/i18n/messages";
import { SITE_NAME } from "@/lib/site";
import { DevelopBody } from "../_pages/develop";

const t = pageMessages("en").develop;

/** The body is shared with `/zh/develop`; see `_pages/develop.tsx`. */
export const metadata: Metadata = {
  title: t.title,
  description: fill(t.description, { site: SITE_NAME }),
  alternates: localeAlternates("/develop", "en"),
};

export default function DevelopPage() {
  return <DevelopBody locale="en" />;
}
