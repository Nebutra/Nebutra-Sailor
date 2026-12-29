/** 仅在构建与测试中读取示例文件，前端只接收高亮结果和可复制的原文。 */
import { readFileSync } from "node:fs";

const examples = [
  { id: "vue", file: "App.vue", docs: "quickstart" },
  { id: "market-data", file: "market-data.ts", docs: "market-data/provider-api" },
];

/** 从同一份源码生成可复制的内容，避免手写示例与类型检查脱节。 */
export const SNIPPETS = examples.map((example) => {
  const path = new URL(`./examples/${example.file}`, import.meta.url);
  return { ...example, path, code: readFileSync(path, "utf8").trimEnd() };
});
