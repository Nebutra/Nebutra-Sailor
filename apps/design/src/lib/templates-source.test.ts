import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TEMPLATES_DIR } from "./templates";
import { renderTemplateSources } from "./templates-source";
import TEMPLATE_SOURCES from "./templates-source.generated.json";

const dir = join(__dirname, "../..", TEMPLATES_DIR);
const onDisk = Object.fromEntries(
  readdirSync(dir)
    .filter((f) => f.endsWith(".tsx"))
    .sort()
    .map((f) => [f, readFileSync(join(dir, f), "utf8")]),
);

describe("renderTemplateSources", () => {
  it("renders JSON whose strings round-trip exactly", () => {
    const files = { "a.tsx": 'const s = "x";\n\u0060y\u0060\n', "b.tsx": "\\n" };
    expect(JSON.parse(renderTemplateSources(files))).toEqual(files);
    expect(renderTemplateSources(files).endsWith("}\n")).toBe(true);
  });

  it("sorts files so the output does not depend on directory order", () => {
    const a = renderTemplateSources({ "b.tsx": "b", "a.tsx": "a" });
    const b = renderTemplateSources({ "a.tsx": "a", "b.tsx": "b" });
    expect(a).toBe(b);
    expect(a.indexOf('"a.tsx"')).toBeLessThan(a.indexOf('"b.tsx"'));
  });
});

describe("templates-source.generated.json", () => {
  // The code view ships these strings in the bundle, so no route reads the
  // filesystem. This keeps them equal to the files; `-u` rewrites the JSON.
  it("is in sync with src/templates (run this file with -u to regenerate)", async () => {
    await expect(renderTemplateSources(onDisk)).toMatchFileSnapshot(
      "./templates-source.generated.json",
    );
  });

  it("carries every template file", () => {
    expect(Object.keys(TEMPLATE_SOURCES).sort()).toEqual(Object.keys(onDisk).sort());
  });
});
