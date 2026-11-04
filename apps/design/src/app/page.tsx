import type { Metadata } from "next";
import { localeAlternates } from "@/lib/i18n/locale";
import { HomeBody } from "./(hub)/_pages/home";

/** The body is shared with `/zh`; see `(hub)/_pages/home.tsx`. */
export const metadata: Metadata = {
  alternates: localeAlternates("/", "en"),
};

export default function HomePage() {
  return <HomeBody locale="en" />;
}
