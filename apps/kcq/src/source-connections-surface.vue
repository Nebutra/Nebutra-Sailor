<!-- 数据源搜索栏只放管理入口，完整表单使用工作台原生弹窗。 -->
<script setup lang="ts">
import { BaseButton, BaseModal } from "@363045841yyt/klinechart";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { shallowRef, watch } from "vue";
import { SourceConnections, type SourceConnectionsProps } from "./source-connections";

const props = defineProps<SourceConnectionsProps>();
const title = "行情数据源";
const open = shallowRef(false);
const host = shallowRef<HTMLDivElement | null>(null);

// 原生弹窗延迟挂载内容。表单跟随容器创建和销毁，关闭时清除未提交的凭据。
watch(host, (element, _previous, onCleanup) => {
  if (!element) return;
  const root = createRoot(element);
  const stop = watch(
    () => ({ ...props }),
    (values) => root.render(createElement(SourceConnections, values)),
    { immediate: true },
  );
  onCleanup(() => {
    stop();
    root.unmount();
  });
});
</script>

<template>
  <BaseButton size="sm" variant="chip" aria-haspopup="dialog" @click="open = true">
    {{ title }}
  </BaseButton>
  <BaseModal v-model:open="open" :title="title" size="lg" initial-focus="container">
    <div ref="host" />
  </BaseModal>
</template>
