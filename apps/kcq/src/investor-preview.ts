/** 先划分预览存储空间，再加载图表模块。预览不初始化用户会话和云服务。 */
import { configureBrowserPersistenceScope } from "@363045841yyt/klinechart-core/persistence-scope";
import { createApp } from "vue";
import "./styles.css";

configureBrowserPersistenceScope("nebutra-kcq-investor-preview");

/** 独立入口加载失败时保留原有链接。 */
async function mountPreview() {
  const { default: Preview } = await import("./investor-preview.vue");
  createApp(Preview).mount("#app");
}

void mountPreview().catch((error) => console.error("KCQ preview", error));
