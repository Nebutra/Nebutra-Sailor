"use client";

import { FullPageStatus } from "@nebutra/ui/layout";
import { useEffect } from "react";
import { useDesignLocale } from "@/components/locale-provider";

/**
 * A route segment threw. The root layout still stands, so this keeps the app's
 * chrome; `reset` re-renders the segment in place rather than reloading.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { locale } = useDesignLocale();
  const isZh = locale === "zh";

  useEffect(() => {
    // The digest ties this browser log to the server's entry for the same error.
    console.error(error.digest ?? error);
  }, [error]);

  return (
    <FullPageStatus
      variant="section"
      code={isZh ? "加载异常" : "Error"}
      title={isZh ? "页面未能完成加载" : "This page didn't load."}
      description={
        isZh
          ? "当前路由渲染时发生异常，请尝试重新加载或返回首页。"
          : "Something went wrong on our side. Try again; it usually works the second time."
      }
      primaryAction={{ label: isZh ? "重试" : "Try again", onClick: reset }}
      secondaryAction={{ label: isZh ? "返回首页" : "Go home", href: "/" }}
      {...(error.digest ? { meta: { errorId: error.digest } } : {})}
    />
  );
}
