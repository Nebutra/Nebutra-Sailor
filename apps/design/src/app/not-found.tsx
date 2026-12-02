"use client";

import { FullPageStatus } from "@nebutra/ui/layout";
import { useDesignLocale } from "@/components/locale-provider";

/** No route matched the address. */
export default function NotFound() {
  const { locale } = useDesignLocale();
  const isZh = locale === "zh";

  return (
    <FullPageStatus
      // Inside the site shell: the header, rail and footer are already there.
      variant="section"
      code={isZh ? "404 · 未找到页面" : "Error 404"}
      title={isZh ? "未找到该页面" : "We couldn't find that page."}
      description={
        isZh
          ? "链接地址可能拼写有误，或该文档章节已迁移至新的入口。"
          : "The address may be mistyped, or the page has moved."
      }
      primaryAction={{ label: isZh ? "返回首页" : "Go home", href: "/" }}
    />
  );
}
