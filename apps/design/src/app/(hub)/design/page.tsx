import type { Metadata } from "next";
import { fill } from "@/lib/i18n/format";
import { localeAlternates } from "@/lib/i18n/locale";
import { pageMessages } from "@/lib/i18n/messages";
import { SITE_NAME } from "@/lib/site";
import { DesignBody } from "../_pages/design";

const t = pageMessages("en").design;

/** The body is shared with `/zh/design`; see `_pages/design.tsx`. */
export const metadata: Metadata = {
  title: t.title,
  description: fill(t.description, { site: SITE_NAME }),
  alternates: localeAlternates("/design", "en"),
};

export default function DesignPage() {
  return <DesignBody locale="en" />;
}
