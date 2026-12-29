<!-- 在 Vue 应用根部挂载一个工作台。 -->
<script setup lang="ts">
import { onScopeDispose } from 'vue'
import * as KCQ from '@363045841yyt/klinechart'
import '@363045841yyt/klinechart/style.css'

const host = KCQ.createPersistedMarketDataHost()
KCQ.provideBrowserAppRuntime(host.context, true, console.error)
onScopeDispose(() => host.dispose())
</script>

<template>
  <KCQ.KlineWorkbench style="height: 480px" />
</template>
