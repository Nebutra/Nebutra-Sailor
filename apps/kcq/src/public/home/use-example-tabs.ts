/** 文件切换支持方向键、首尾键及循环聚焦。 */
import { shallowRef, useTemplateRef } from "vue";

/** 每份示例对应一个标签和一个面板，焦点与所选文件同步。 */
export function useExampleTabs(count: number) {
  const active = shallowRef(0);
  const tabs = useTemplateRef<HTMLButtonElement[]>("tabs");

  /** 只接管横向标签栏支持的按键。 */
  function onKey(event: KeyboardEvent) {
    const target = {
      ArrowRight: (active.value + 1) % count,
      ArrowLeft: (active.value + count - 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    active.value = target;
    tabs.value?.[target]?.focus();
  }

  return { active, onKey };
}
