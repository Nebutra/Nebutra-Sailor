// @brand-exempt: design-system documentation copy; product name flows through SITE_NAME.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LocaleText } from "@/components/locale-provider";
import type { BlockEntry } from "@/components/showcase-block";
import { ShowcaseBrowser } from "@/components/showcase-browser";
import { blockStatus, entryHref, showcaseItems } from "@/lib/showcase";
import { BLOCKS } from "@/lib/showcase-blocks";
import { readBlockSource } from "@/lib/showcase-source";
import { SITE_NAME } from "@/lib/site";
import { PageHeader } from "../../(tokens)/tokens/_components/primitives";
import { CommandPaletteBlock } from "./_blocks/command-palette";
import { ForgeDeployList } from "./_blocks/forge-deploy-list";
import { KcqMarketToolbar } from "./_blocks/kcq-market-toolbar";
import { ResultStates } from "./_blocks/result-states";
import { RouterRevokeKey } from "./_blocks/router-revoke-key";
import { SettingsForm } from "./_blocks/settings-form";
import { TableToolbar } from "./_blocks/table-toolbar";
import { ToastStack } from "./_blocks/toast-stack";

export const metadata: Metadata = {
  title: `Showcase — ${SITE_NAME}`,
  description: `Full-scale 1:1 component specimens and production blocks for ${SITE_NAME}, organized across Core, Patterns, Blocks, Expressive, and Lab.`,
};

const PREVIEWS: Record<string, ReactNode> = {
  "router-revoke-key": <RouterRevokeKey />,
  "forge-deploy-list": <ForgeDeployList />,
  "kcq-market-toolbar": <KcqMarketToolbar />,
  "settings-form": <SettingsForm />,
  "result-states": <ResultStates />,
  "command-palette": <CommandPaletteBlock />,
  "toast-stack": <ToastStack />,
  "table-toolbar": <TableToolbar />,
};

export default function ShowcasePage() {
  const items = showcaseItems();

  const blocks: BlockEntry[] = BLOCKS.map((block) => ({
    id: block.id,
    title: block.title,
    titleZh: block.titleZh,
    product: block.product,
    productZh: block.productZh,
    blurb: block.blurb,
    blurbZh: block.blurbZh,
    file: block.file,
    status: blockStatus(block.uses.map((use) => use.id)),
    uses: block.uses.map((use) => ({ id: use.id, name: use.name, href: entryHref(use.id) })),
    code: readBlockSource(block.file),
    preview: PREVIEWS[block.id] ?? null,
  }));

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/showcase" title="Showcase" titleZh="组件与区块展厅">
        <p>
          <LocaleText
            en="Every component rendered at its true 1:1 product scale — start with Core primitives, compose into Patterns, or copy production Blocks verbatim."
            zh="所有组件均按 1:1 真实产品尺寸渲染，绝不缩略失真——从核心原语起步、组合成交互模式，或直接复制完整生产区块源码。"
          />
        </p>
      </PageHeader>
      <ShowcaseBrowser blocks={blocks} items={items} />
    </div>
  );
}
