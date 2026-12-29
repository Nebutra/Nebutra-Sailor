/** 投资人预览独立构建，禁止绕回账号工作台，也不能再引用过时的静态截图。 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("investor preview", () => {
  it("embeds one lazy workbench in place of the two captures", () => {
    const hero = read("./public/investors/investors-hero.vue");
    const product = read("./public/investors/investors-product.vue");
    expect(hero).toContain('src="/investor-preview.html"');
    expect(hero).toContain('loading="lazy"');
    expect(hero + product).not.toMatch(/<picture|<img|WorkstationShot|\.webp/);
    expect(read("../investor-preview.html")).toContain('name="robots" content="noindex"');
  });

  it("sets a separate scope before loading the real workbench and disables private services", () => {
    const entry = read("./investor-preview.ts");
    const preview = read("./investor-preview.vue");
    const scope = entry.indexOf("configureBrowserPersistenceScope(");
    expect(scope).toBeGreaterThan(0);
    expect(entry.indexOf('import("./investor-preview.vue")')).toBeGreaterThan(scope);
    expect(preview).toContain("<KlineWorkbench");
    for (const flag of ["agent", "scripts", "restore-layout"]) {
      expect(preview).toContain(`:${flag}="false"`);
    }
    expect(entry + preview).not.toMatch(/@nebutra\/auth|workbench-agent|\.\/main["']/);
  });
});
