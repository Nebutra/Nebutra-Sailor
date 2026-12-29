/** 同步两个市场的交易日，用茅台的首日收盘价作为指数对比线的起点。 */
import { CACHED_BARS, tradingDate } from "../hero/bars";
import comparison from "./comparison-bars.json";

const bars = CACHED_BARS.slice(-60);
const closes = new Map<number, number>();
for (const [timestamp, close] of comparison.bars) {
  if (typeof timestamp === "number" && typeof close === "number") closes.set(timestamp, close);
}
const base = closes.get(bars[0]!.timestamp);
const reference = bars.map(({ timestamp }) => {
  const close = closes.get(timestamp);
  return base && close ? (close / base) * bars[0]!.close : null;
});
const dates = Array.from({ length: 5 }, (_, index) => {
  const bar = bars[Math.round((bars.length - 1) * index / 4)]!;
  return tradingDate(bar.timestamp).slice(5);
});
export const series = { bars, reference, dates };
