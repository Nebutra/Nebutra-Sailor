<!--
  The public pages' icon set: one 16px grid, 1.5px strokes, round joins (CP 25: one stroke width,
  one corner language). Decorative by default; the control that holds it carries the label.
  `arrow` is two parts so `.button-arrow` can grow its shaft on hover (research F1).
-->
<script setup lang="ts">
type Part = { d: string; class?: string; fill?: boolean };
const PATHS: Record<IconName, readonly Part[]> = {
  arrow: [
    { d: "M3 8h9.5", class: "arrow-shaft" },
    { d: "M9 4.5 12.5 8 9 11.5", class: "arrow-head" },
  ],
  external: [{ d: "M6 3.5H3.5v9h9V10M9 3h4v4M13 3 7.5 8.5" }],
  copy: [
    {
      d: "M5.5 5.5V3.5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M3.5 5.5h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Z",
    },
  ],
  check: [{ d: "M3 8.5 6.5 12 13 4.5" }],
  pause: [{ d: "M5.5 3.5v9M10.5 3.5v9" }],
  play: [{ d: "M5 3.2v9.6L12.5 8 5 3.2Z" }],
  replay: [{ d: "M3 8a5 5 0 1 0 1.5-3.6M3 2.5v3h3" }],
  "step-back": [{ d: "M4 3.5v9M12 3.5 6.5 8l5.5 4.5Z" }],
  "step-forward": [{ d: "M12 3.5v9M4 3.5 9.5 8 4 12.5Z" }],
  prompt: [{ d: "M3 4.5 6.5 8 3 11.5M8 11.5h5" }],
  system: [{ d: "M2.5 3.5h11v7h-11zM6 13.5h4M8 10.5v3" }],
  light: [
    {
      d: "M8 5.25a2.75 2.75 0 1 1 0 5.5 2.75 2.75 0 0 1 0-5.5ZM8 1.5v1.25M8 13.25v1.25M14.5 8h-1.25M2.75 8H1.5M12.6 3.4l-.9.9M4.3 11.7l-.9.9M12.6 12.6l-.9-.9M4.3 4.3l-.9-.9",
    },
  ],
  dark: [{ d: "M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5Z" }],
  star: [{ d: "M8 2.25l1.75 3.6 3.95.55-2.87 2.77.7 3.93L8 11.25 4.47 13.1l.7-3.93L2.3 6.4l3.95-.55Z" }],
  search: [{ d: "M7.25 12.25a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM11 11l3 3" }],
  close: [{ d: "M4 4l8 8M12 4l-8 8" }],
  grid: [{ d: "M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z" }],
  code: [{ d: "M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9 3l-2 10" }],
  bell: [{ d: "M8 2.2a4 4 0 0 0-4 4v2.6L2.7 10.5h10.6L12 8.8V6.2a4 4 0 0 0-4-4ZM6.6 12.5a1.5 1.5 0 0 0 2.8 0" }],
  spark: [{ d: "M8 2l1.4 3.9L13.5 7.3l-4.1 1.4L8 12.8 6.6 8.7 2.5 7.3l4.1-1.4L8 2Z" }],
  github: [
    {
      d: "M8 1.4a6.6 6.6 0 0 0-2.09 12.86c.33.06.45-.14.45-.32v-1.13c-1.84.4-2.23-.88-2.23-.88-.3-.76-.73-.96-.73-.96-.6-.41.05-.4.05-.4.66.05 1.01.68 1.01.68.59 1.01 1.54.72 1.92.55.06-.43.23-.72.42-.88-1.47-.17-3.01-.73-3.01-3.27 0-.72.26-1.31.68-1.77-.07-.17-.3-.84.06-1.75 0 0 .56-.18 1.82.68a6.3 6.3 0 0 1 3.32 0c1.26-.86 1.82-.68 1.82-.68.36.91.13 1.58.06 1.75.42.46.68 1.05.68 1.77 0 2.55-1.55 3.1-3.02 3.26.24.21.45.62.45 1.25v1.85c0 .18.12.39.46.32A6.6 6.6 0 0 0 8 1.4Z",
      fill: true,
    },
  ],
  crosshair: [{ d: "M8 2v4M8 10v4M2 8h4M10 8h4M8 9.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z" }],
  trendline: [{ d: "M3 12.5 13 3.5M3 13.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM13 4.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" }],
  fib: [{ d: "M2.5 3.5h11M2.5 6.8h11M2.5 10.2h11M2.5 13h7" }],
  ruler: [{ d: "M2.5 11.5 11.5 2.5l2 2-9 9-2-2ZM6 8l1.2 1.2M8.5 5.5l1.2 1.2" }],
};

defineProps<{ name: IconName; size?: number }>();
</script>
<script lang="ts">
export type IconName =
  | "arrow"
  | "external"
  | "copy"
  | "check"
  | "pause"
  | "play"
  | "replay"
  | "step-back"
  | "step-forward"
  | "prompt"
  | "system"
  | "light"
  | "dark"
  | "star"
  | "search"
  | "close"
  | "grid"
  | "code"
  | "bell"
  | "spark"
  | "github"
  | "crosshair"
  | "trendline"
  | "fib"
  | "ruler";
</script>
<template>
  <svg
    class="kcq-icon"
    :width="size ?? 16"
    :height="size ?? 16"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path
      v-for="(part, index) in PATHS[name]"
      :key="index"
      :d="part.d"
      :class="part.class"
      :fill="part.fill ? 'currentColor' : undefined"
      :stroke="part.fill ? 'none' : undefined"
    />
  </svg>
</template>
<style scoped>
.kcq-icon {
  flex: none;
}
</style>
