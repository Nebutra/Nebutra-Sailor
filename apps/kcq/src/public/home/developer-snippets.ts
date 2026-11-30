/**
 * Integration snippets for the published Vue product and its advanced Agent entry.
 * developer-snippets.test.ts checks their imports against the pinned source.
 */
export const SNIPPETS = [
  {
    id: "vue",
    label: "Vue",
    file: "Chart.vue",
    code: `<script setup>
import { KlineWorkbench } from '@363045841yyt/klinechart'
import '@363045841yyt/klinechart/style.css'
</script>

<template>
  <KlineWorkbench style="height: 480px" />
</template>`,
  },
  {
    id: "market-data",
    label: "Market data",
    file: "market-data.ts",
    code: `import { createMarketDataHost, type MarketDataSource } from '@363045841yyt/klinechart'

export function connect(source: MarketDataSource) {
  const marketDataContext = createMarketDataHost()
  marketDataContext.registerDataSource(source)
  return marketDataContext
}`,
  },
  {
    id: "agent",
    label: "Agent tools",
    file: "agent.ts",
    code: `import type { KlineWorkbenchHandle } from '@363045841yyt/klinechart'
import { BrowserAgentBridge } from '@363045841yyt/klinechart/agent'

export function attachAgent(workbench: KlineWorkbenchHandle) {
  return new BrowserAgentBridge({
    getChartAgent: () => workbench.getController()?.agent,
  })
}`,
  },
] as const;
