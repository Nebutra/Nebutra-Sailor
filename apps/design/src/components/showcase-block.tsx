"use client";

import { CodeBlock, Tabs, TabsContent, TabsList, TabsTrigger } from "@nebutra/ui/primitives";
import Link from "next/link";
import type { ReactNode } from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { StatusBadge } from "@/components/showcase-status";
import type { ShowcaseStatus } from "@/lib/showcase-model";

export interface BlockUseLink {
  id: string;
  name: string;
  href: string | null;
}

export interface BlockEntry {
  id: string;
  title: string;
  titleZh: string;
  product: string;
  productZh: string;
  blurb: string;
  blurbZh: string;
  file: string;
  status: ShowcaseStatus;
  uses: BlockUseLink[];
  /** The block's source file, verbatim. */
  code: string;
  preview: ReactNode;
}

/**
 * One block: the scene at its real size, the Core components it is made of
 * (each a link), and the file it renders from, ready to copy.
 */
export function ShowcaseBlock({ block }: { block: BlockEntry }) {
  const { isZh, t } = useDesignLocale();
  const displayTitle = isZh ? block.titleZh : block.title;
  const displayProduct = isZh ? block.productZh : block.product;
  const displayBlurb = isZh ? block.blurbZh : block.blurb;

  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-hairline bg-card @min-[576px]/grid:col-span-6">
      <div className="flex flex-col gap-2.5 px-5 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-baseline gap-2.5">
            <h3 className="m-0 text-base text-foreground">{displayTitle}</h3>
            <span className="text-muted-foreground text-xs">{displayProduct}</span>
          </div>
          <StatusBadge status={block.status} />
        </div>
        <p className="m-0 max-w-2xl text-neutral-11 text-sm leading-relaxed">{displayBlurb}</p>
        <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-xs">
          <span className="text-foreground">{t("Built from", "组合自")}</span>
          {block.uses.map((use, i) => (
            <span key={use.id}>
              {use.href ? (
                <Link
                  className="font-mono text-foreground/90 underline-offset-4 hover:underline"
                  href={use.href}
                >
                  {use.name}
                </Link>
              ) : (
                <span className="font-mono text-foreground/90">{use.name}</span>
              )}
              {i < block.uses.length - 1 ? "," : ""}
            </span>
          ))}
        </p>
      </div>

      <Tabs className="mt-4 w-full" defaultValue="preview">
        <TabsList
          aria-label={t(`${block.title} views`, `${block.titleZh} 视图切换`)}
          className="mx-5"
          variant="line"
        >
          <TabsTrigger value="preview">{t("Preview", "实时预览")}</TabsTrigger>
          <TabsTrigger value="code">{t("Code", "源码")}</TabsTrigger>
        </TabsList>
        <TabsContent className="m-0" value="preview">
          <div className="border-hairline border-t bg-background p-5">{block.preview}</div>
        </TabsContent>
        <TabsContent className="m-0" value="code">
          <div className="border-hairline border-t bg-background">
            <CodeBlock filename={block.file} language="tsx" maxHeight={520}>
              {block.code}
            </CodeBlock>
          </div>
        </TabsContent>
      </Tabs>
    </li>
  );
}
