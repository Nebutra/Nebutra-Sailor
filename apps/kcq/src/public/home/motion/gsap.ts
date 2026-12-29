/** 首屏按需加载 GSAP，行情对比图独立使用被动滚动监听，避免空闲页面持续刷新。 */
export const EASE_OUT = "power4.out";

/** Motion is allowed; every GSAP context is created under this query and reverts when it flips. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

let loading: Promise<typeof import("gsap")["gsap"]> | undefined;
export function loadGsap() {
  loading ??= import("gsap").then((module) => module.gsap);
  return loading;
}
