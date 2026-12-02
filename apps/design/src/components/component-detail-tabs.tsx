"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@nebutra/ui/primitives";
import * as React from "react";
import { A11yList, DoDont, KeyboardTable } from "@/components/component-guidance";
import { BAND } from "@/components/component-section";
import { useDesignLocale } from "@/components/locale-provider";
import type { Guidance } from "@/lib/components/guidance";
import { PreviewTheme } from "@/lib/components/preview-theme";

type DetailTab = "examples" | "api" | "guidelines";

const HASH_TO_TAB: Record<string, DetailTab> = {
  "#api": "api",
  "#guidelines": "guidelines",
  "#keyboard-and-accessibility": "guidelines",
  "#do-and-dont": "guidelines",
  "#examples": "examples",
  "#states": "examples",
};

export interface ComponentDetailTabsProps {
  examplesContent: React.ReactNode;
  statesContent: React.ReactNode;
  apiContent: React.ReactNode;
  apiPropCount?: number | undefined;
  guidance?: Guidance | undefined;
}

export function ComponentDetailTabs({
  examplesContent,
  statesContent,
  apiContent,
  apiPropCount,
  guidance,
}: ComponentDetailTabsProps) {
  const { t } = useDesignLocale();
  const [activeTab, setActiveTab] = React.useState<DetailTab>("examples");

  React.useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.toLowerCase();
      if (!hash) return;
      const mapped = HASH_TO_TAB[hash];
      if (mapped) {
        setActiveTab(mapped);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const fallbackA11y = React.useMemo(
    () => [
      {
        title: t("Global focus-visible contract", "全局键盘焦点轮廓规范"),
        body: t(
          "Keyboard focus rings come exclusively from the L0 --shadow-focus token on :focus-visible; avoid adding local ring utilities around this component.",
          "键盘聚焦轮廓统一由 L0 令牌 --shadow-focus 在 :focus-visible 时提供，请勿在业务调用处叠加额外焦点环样式。",
        ),
      },
      {
        title: t("Theme & contrast parity", "深浅色与语义对比度一致性"),
        body: t(
          "Surface, text, and hairline tokens adapt automatically across Light and Dark modes — verify side by side with Split mode in Examples & States.",
          "背景表面、文本层级与细边框均绑定语义令牌，可在“用法示例与状态”中开启“双栏对比”同时检视浅色与深色对比度。",
        ),
      },
      {
        title: t("Reduced-motion respect", "减弱动态效果遵循"),
        body: t(
          "Transitions target explicit properties (color, opacity, transform) and automatically collapse or fade under prefers-reduced-motion.",
          "过渡动画仅作用于明确声明的属性（颜色、透明度、位移缩放），并在系统开启减弱动态时自动降级。",
        ),
      },
      {
        title: t("Live interactive verification", "真实组件状态矩阵验证"),
        body: t(
          "Every specimen in Examples & States mounts the real @nebutra/ui primitive so Tab order, ARIA attributes, and pointer states can be tested directly.",
          "“用法示例与状态”中的每个单元格均挂载真实 @nebutra/ui 组件，可直接通过 Tab 键与屏幕阅读器检验无障碍契约。",
        ),
      },
    ],
    [t],
  );

  const hasDosDonts = Boolean(guidance?.dos && guidance.donts);
  const hasKeyboard = Boolean(guidance?.keyboard && guidance.keyboard.length > 0);
  const a11yItems = guidance?.a11y && guidance.a11y.length > 0 ? guidance.a11y : fallbackA11y;

  return (
    <div className={`${BAND} border-hairline border-t py-10`}>
      <Tabs
        onValueChange={(next: string) => setActiveTab(next as DetailTab)}
        size="md"
        value={activeTab}
        variant="default"
      >
        <TabsList aria-label={t("Component documentation sections", "组件文档分栏")}>
          <TabsTrigger value="examples">{t("Examples & States", "用法示例与状态")}</TabsTrigger>
          <TabsTrigger
            {...(apiPropCount && apiPropCount > 0
              ? {
                  badge: <span className="font-mono tabular-nums">{apiPropCount}</span>,
                }
              : {})}
            value="api"
          >
            {t("API Reference", "API 属性")}
          </TabsTrigger>
          <TabsTrigger value="guidelines">{t("Guidelines & A11y", "设计准则与无障碍")}</TabsTrigger>
        </TabsList>

        <TabsContent className="mt-6 text-base text-foreground" value="examples">
          <PreviewTheme>
            <div className="pt-6">{examplesContent}</div>
            {statesContent}
          </PreviewTheme>
        </TabsContent>

        <TabsContent className="mt-6 text-base text-foreground" value="api">
          {apiContent}
        </TabsContent>

        <TabsContent className="mt-6 text-base text-foreground" value="guidelines">
          <div className="flex flex-col gap-10">
            {hasDosDonts && guidance?.dos && guidance.donts ? (
              <div className="flex flex-col gap-4">
                <h3 className="m-0 text-foreground text-lg leading-heading tracking-heading">
                  {t("Usage guidelines", "使用准则")}
                </h3>
                <DoDont donts={guidance.donts} dos={guidance.dos} />
              </div>
            ) : null}

            {hasKeyboard && guidance?.keyboard ? (
              <div className="flex flex-col gap-4">
                <h3 className="m-0 text-foreground text-lg leading-heading tracking-heading">
                  {t("Keyboard interaction", "键盘交互")}
                </h3>
                <KeyboardTable rows={guidance.keyboard} />
              </div>
            ) : null}

            <div className="flex flex-col gap-4">
              <h3 className="m-0 text-foreground text-lg leading-heading tracking-heading">
                {t("Accessibility", "无障碍设计")}
              </h3>
              <A11yList items={a11yItems} />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
