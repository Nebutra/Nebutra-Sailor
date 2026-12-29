/** 在根组件中使用自有行情源。 */
import { onScopeDispose } from 'vue'
import {
  createMarketDataHost,
  provideBrowserAppRuntime,
  type MarketDataSource,
} from '@363045841yyt/klinechart'

/** 用已有的行情接口替代默认宿主。 */
export function useMarketData(source: MarketDataSource) {
  const host = createMarketDataHost()
  host.registerDataSource(source)
  provideBrowserAppRuntime(host, true, console.error)
  onScopeDispose(() => host.dispose())
}
