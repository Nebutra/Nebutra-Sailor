import { pickMessages } from "@nebutra/i18n/messages";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { StudioFrame } from "@/nebutra/studio/studio-frame";

export const metadata: Metadata = {
  title: "Sailor Studio — catalog frame",
  robots: { index: false, follow: false },
};

/**
 * Sync the requested light/dark mode from the initial URL hash before React
 * hydrates so opening the Components catalog on a dark preset never flashes
 * light (nor vice versa).
 */
const FRAME_MODE_BOOT_SCRIPT = `(()=>{try{var p=new URLSearchParams(location.hash.replace(/^#/,""));var m=p.get("mode");if(m!=="dark"&&m!=="light")return;var h=document.documentElement;h.classList.toggle("dark",m==="dark");h.classList.toggle("light",m!=="dark");h.style.colorScheme=m;}catch{}})();`;

/**
 * The document Sailor Studio's Components view renders in (frame-protocol.ts).
 * Bare — no rail — and never indexed: it is part of the Studio page, not a page.
 */
export default async function StudioFramePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  setRequestLocale(lang);
  const messages = await getMessages({ locale: lang });

  return (
    <main id="main-content" className="min-h-dvh bg-background text-foreground">
      <script
        id="studio-frame-mode-boot"
        dangerouslySetInnerHTML={{ __html: FRAME_MODE_BOOT_SCRIPT }}
      />
      <NextIntlClientProvider locale={lang} messages={pickMessages(messages, ["sailorStudio"])}>
        <StudioFrame />
      </NextIntlClientProvider>
    </main>
  );
}
