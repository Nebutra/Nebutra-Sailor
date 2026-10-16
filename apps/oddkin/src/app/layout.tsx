import "./globals.css";
import { CjkFontFace, cjkFontClassName } from "@nebutra/fonts/next/cjk";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "奇偶 Oddkin", template: "%s · 奇偶" },
  description: "一个人是奇，两个人是偶。你、TA，和你们追的角色，在同一张人格地图上。",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" className={cjkFontClassName}>
      <body className="min-h-dvh bg-paper font-sans text-ink antialiased">
        <CjkFontFace />
        <div className="relative z-10">
          <Providers>{children}</Providers>
        </div>
      </body>
    </html>
  );
}
