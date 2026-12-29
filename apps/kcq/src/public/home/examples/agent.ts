/** 将已挂载的工作台交给 Agent 客户端。 */
import type { KlineWorkbenchHandle } from '@363045841yyt/klinechart'
import { getChartAgentClient } from '@363045841yyt/klinechart/agent'

/** 绑定工作台并返回客户端。 */
export function attachAgent(workbench: KlineWorkbenchHandle) {
  const client = getChartAgentClient()
  client.bindChartAgent(workbench.getController()?.agent)
  return client
}
