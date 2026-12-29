/** 文件标签支持鼠标、方向键和首尾键。指示器在用户切换时才读取几何尺寸。 */
import { shallowRef } from "vue";

/** 根据当前文件与键位计算目标，其他按键交给浏览器处理。 */
export function nextFileIndex(key: string, current: number, count: number) {
  switch (key) {
    case "ArrowRight":
      return (current + 1) % count;
    case "ArrowLeft":
      return (current + count - 1) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
  }
}

/** 以旧底板的屏幕位置为起点，快速反向点击时从当前帧接续。 */
function slideIndicator(from: HTMLElement, to: HTMLElement) {
  const previous = from.querySelector<HTMLElement>(".tab-face");
  const next = to.querySelector<HTMLElement>(".tab-face");
  if (!previous || !next || !next.animate) return;
  const start = previous.getBoundingClientRect();
  const end = to.getBoundingClientRect();
  for (const animation of previous.getAnimations()) animation.cancel();
  if (!end.width || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  next.animate(
    [
      { transform: `translateX(${start.left - end.left}px) scaleX(${start.width / end.width})` },
      { transform: "none" },
    ],
    { duration: 240, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
  );
}

/** 焦点与面板立即切换，动效只负责视觉过渡。 */
export function useExampleTabs(count: number) {
  const active = shallowRef(0);

  /** 点击与键盘导航使用同一条更新路径。 */
  function select(tab: HTMLElement, index: number) {
    if (active.value === index) return;
    const previous = tab.closest('[role="tablist"]')?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (previous) slideIndicator(previous, tab);
    active.value = index;
  }

  /** 即使点击图标也使用整个标签作为目标。 */
  function onClick(event: MouseEvent, index: number) {
    if (event.currentTarget instanceof HTMLElement) select(event.currentTarget, index);
  }

  /** 只在键盘切换时主动移动焦点。 */
  function onKey(event: KeyboardEvent) {
    const target = nextFileIndex(event.key, active.value, count);
    if (target === undefined || !(event.currentTarget instanceof HTMLElement)) return;
    const tab = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[target];
    if (!tab) return;
    event.preventDefault();
    select(tab, target);
    tab.focus();
  }

  return { active, onClick, onKey };
}
