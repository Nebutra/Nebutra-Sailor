/** Code shown on /develop/config-provider. Kept out of the page so its markup is only the page's. */

export const INSTALL = `"use client";

import { ConfigProvider, enUS, zhCN } from "@nebutra/ui/config";
import type { ReactNode } from "react";

const PACKS = { "en-US": enUS, "zh-CN": zhCN };

export function Providers({
  locale,
  direction,
  children,
}: {
  locale: keyof typeof PACKS;
  direction: "ltr" | "rtl";
  children: ReactNode;
}) {
  return (
    <ConfigProvider locale={PACKS[locale]} direction={direction}>
      {children}
    </ConfigProvider>
  );
}`;

export const SERVER_LAYOUT = `// Strings cross the server boundary; packs stay client-side.
<html lang={lang} dir={dir}>
  <body>
    <Providers locale={lang === "zh" ? "zh-CN" : "en-US"} direction={dir}>
      {children}
    </Providers>
  </body>
</html>`;

export const NESTING = `<ConfigProvider locale={zhCN}>
  <App />

  {/* An English support widget inside a Chinese app. */}
  <ConfigProvider locale={enUS}>
    <SupportWidget />
  </ConfigProvider>

  {/* One string changed; everything else stays Chinese. */}
  <ConfigProvider labels={{ dataList: { emptyTitle: "还没有项目" } }}>
    <ProjectList />
  </ConfigProvider>
</ConfigProvider>`;

export const PACK = `import type { Locale } from "@nebutra/ui/config";
import { ja } from "react-day-picker/locale";

export const jaJP = {
  code: "ja-JP", // BCP-47, handed to Intl for numbers, dates and sorting
  dateLocale: ja, // month and weekday names, first day of the week, calendar labels
  labels: {
    common: { close: "閉じる", loading: "読み込み中", /* … */ },
    pagination: { previous: "前へ", next: "次へ", goToNext: "次のページへ: {title}", /* … */ },
    // …every section of enUS.labels
  },
} satisfies Locale; // a missing or extra key fails tsc`;
