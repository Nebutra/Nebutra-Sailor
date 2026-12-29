/** 图表随视口内的可见高度连续推进，滚动方向、速度和停留时间都由用户决定。 */
import { useIntersectionObserver, usePreferredReducedMotion } from "@vueuse/core";
import { computed, shallowRef, watchPostEffect } from "vue";

/** 把某一段滚动距离映射到 0 到 1，超过两端时保持首尾画面。 */
function segment(position: number, start: number, end: number) {
  return Math.min(1, Math.max(0, (position - start) / (end - start)));
}

/** 以图表高度为单位。横屏时缩短有效行程，保证标题滚出视口前完成对比。 */
export function storyProgress(top: number, height: number, viewport: number) {
  const distance = Math.min(height, viewport * 0.82);
  return distance > 0 ? segment(viewport - top, 0, distance) : 1;
}

/** 让标价线从最新交易日往左展开，等基准线的起点进入视口后再从左往右绘制。 */
export function storyFrame(progress: number) {
  return {
    lift: 1 - segment(progress, 0.15, 1),
    guide: segment(progress, 0.25, 0.58),
    stock: segment(progress, 0.29, 0.46),
    comparison: segment(progress, 0.66, 0.98),
    label: segment(progress, 0.94, 1),
  };
}

/** 沿已绘制的折线移动光点，不跨越缺失的交易日，也不产生新行情。 */
export function lineTip(prices: readonly (number | null)[], fraction: number) {
  const index = fraction * (prices.length - 1);
  const left = prices[Math.floor(index)];
  const right = prices[Math.ceil(index)];
  if (left == null || right == null) return;
  return { index, value: left + (right - left) * (index % 1) };
}

/** 仅在图表附近监听滚动。首屏预渲染、离屏和减少动态效果都保留完整图表。 */
export function useAgentStory() {
  const stage = shallowRef<HTMLElement>();
  const nearby = shallowRef(false);
  const motion = usePreferredReducedMotion();
  const progress = shallowRef(1);
  const frame = computed(() => storyFrame(progress.value));

  useIntersectionObserver(stage, ([entry]) => {
    if (entry) nearby.value = entry.isIntersecting;
  }, { rootMargin: "100% 0px" });

  watchPostEffect((cleanup) => {
    const el = stage.value;
    if (!el || !nearby.value || motion.value === "reduce") {
      progress.value = 1;
      return;
    }
    let pending = 0;
    // 只量未做位移的外框，避免视差改变自身进度。
    const measure = () => {
      pending = 0;
      const { top, height } = el.getBoundingClientRect();
      progress.value = storyProgress(top, height, window.innerHeight);
    };
    // 同帧内滚轮、触摸和尺寸变更只触发一次布局读取，静止时不轮询。
    function schedule() {
      pending ||= requestAnimationFrame(measure);
    }
    const resize = new ResizeObserver(schedule);
    resize.observe(el);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    measure();
    cleanup(() => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resize.disconnect();
      cancelAnimationFrame(pending);
    });
  });

  return { stage, frame };
}
