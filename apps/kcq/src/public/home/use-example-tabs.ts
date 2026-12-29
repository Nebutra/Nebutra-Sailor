/** 文件切换支持方向键、首尾键及循环聚焦。 */
import { shallowRef } from "vue";

/** 每份示例对应一个标签和一个面板，焦点与所选文件同步。 */
export function useExampleTabs(count: number) {
  const active = shallowRef(0);

  /** 只接管横向标签栏支持的按键。 */
  function onKey(event: KeyboardEvent) {
    const target = {
      ArrowRight: (active.value + 1) % count,
      ArrowLeft: (active.value + count - 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    // 仅在用户按键时从当前标签栏取焦点目标，预渲染不注册模板引用。
    if (target === undefined || !(event.currentTarget instanceof HTMLElement)) return;
    const tab = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[target];
    if (!tab) return;
    event.preventDefault();
    active.value = target;
    tab.focus();
  }

  return { active, onKey };
}
