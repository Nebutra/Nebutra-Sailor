"use client";

import { CodeBlock, Tabs, TabsContent, TabsList, TabsTrigger } from "@nebutra/ui/primitives";
import { useDesignLocale } from "@/components/locale-provider";
import { ShowcaseDemo } from "@/components/showcase-demo";
import { demoLabel } from "@/lib/showcase-model";

const BLOCKED_REASON_ZH: Record<string, string> = {
  "Mounts open and covers the page with a scrim": "挂载时默认开启全屏遮罩层",
  "Registers this site's own \u2318K shortcut": "会注册并接管全站 ⌘K 快捷键",
  "Mounts open and portals out of its frame": "挂载时通过 Portal 脱离当前容器边界",
  "A viewport-fixed island by design": "采用全视口固定定位悬浮岛设计",
};

/**
 * One demo at the size it really is, with its source beside it. The stage
 * scrolls if the demo is wider than the column; it never scales.
 */
export function ShowcaseDemoView({
  id,
  code,
  blockedReason,
}: {
  id: string;
  code: string | null;
  blockedReason: string | null;
}) {
  const { isZh, t } = useDesignLocale();
  const label = demoLabel(id);
  const localizedReason =
    blockedReason && isZh ? (BLOCKED_REASON_ZH[blockedReason] ?? blockedReason) : blockedReason;

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-hairline bg-card">
      <Tabs className="w-full" defaultValue="preview">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-3">
          <span className="font-mono text-muted-foreground text-xs">{label}</span>
          <TabsList aria-label={t(`${label} views`, `${label} 视图切换`)} variant="line">
            <TabsTrigger value="preview">{t("Preview", "实时预览")}</TabsTrigger>
            <TabsTrigger disabled={!code} value="code">
              {t("Code", "源码")}
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent className="m-0" value="preview">
          <div className="bg-dot-matrix isolate flex min-h-64 transform-gpu items-center justify-center overflow-auto border-hairline border-t bg-background p-6 [contain:paint]">
            {localizedReason ? (
              <div className="max-w-md rounded-md border border-hairline bg-card px-4 py-3 text-neutral-11 text-sm leading-relaxed">
                {t(
                  `Viewport-level behavior (${localizedReason}) — inspect the Code tab to mount directly in your app.`,
                  `全视口级行为（${localizedReason}）——请切换至「源码」标签直接检视并在应用中挂载体验。`,
                )}
              </div>
            ) : (
              <ShowcaseDemo eager id={id} />
            )}
          </div>
        </TabsContent>
        <TabsContent className="m-0" value="code">
          <div className="border-hairline border-t bg-background">
            {code ? (
              <CodeBlock filename={`${id}.tsx`} language="tsx" maxHeight={520}>
                {code}
              </CodeBlock>
            ) : null}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
