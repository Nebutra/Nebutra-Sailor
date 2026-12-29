<!-- 使用正式工作台的图表、工具栏和行情，预览内关闭账户相关功能。 -->
<script setup lang="ts">
import { KlineWorkbench } from "@363045841yyt/klinechart";
import { useInvestorPreview } from "./use-investor-preview";

const { settings, onReady, retry, failed } = useInvestorPreview();
</script>
<template>
  <KlineWorkbench
    :agent="false"
    :scripts="false"
    :restore-layout="false"
    :chart="{ settings }"
    @controller-ready="onReady"
  />
  <div v-if="failed" role="alert" class="preview-error">
    <span>601360 加载失败</span>
    <button type="button" @click="retry">重试</button>
  </div>
</template>
<style scoped>
.preview-error {
  position: absolute;
  inset: 50% auto auto 50%;
  translate: -50% -50%;
  display: grid;
  justify-items: center;
  gap: var(--klc-space-8);
  background: var(--klc-color-ui-surface);
  color: var(--klc-color-ui-text);
  padding: var(--klc-space-12);
  border-radius: var(--klc-radius-lg);
}
.preview-error button { cursor: pointer; color: var(--klc-color-ui-accent); min-height: var(--klc-density-comfortable); }
</style>
