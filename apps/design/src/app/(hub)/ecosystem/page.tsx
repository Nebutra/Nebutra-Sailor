import type { Metadata } from "next";
import { fill } from "@/lib/i18n/format";
import { localeAlternates } from "@/lib/i18n/locale";
import { pageMessages } from "@/lib/i18n/messages";
import { SITE_NAME } from "@/lib/site";
import { EcosystemBody } from "../_pages/ecosystem";

const t = pageMessages("en").ecosystem;

/** The body is shared with `/zh/ecosystem`; see `_pages/ecosystem.tsx`. */
export const metadata: Metadata = {
  title: t.title,
  description: fill(t.description, { site: SITE_NAME }),
  alternates: localeAlternates("/ecosystem", "en"),
};

export default function EcosystemPage() {
  return <EcosystemBody locale="en" />;
}
