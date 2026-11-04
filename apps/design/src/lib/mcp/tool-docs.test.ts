import { describe, expect, it } from "vitest";
import { GROUPS } from "@/lib/components/registry";
import { toolParameters } from "./tool-docs";
import { TOOLS } from "./tools";

const params = (name: string) => {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) throw new Error(`no tool ${name}`);
  return toolParameters(tool);
};
const param = (tool: string, name: string) => params(tool).find((p) => p.name === name);

describe("toolParameters", () => {
  it("reads a required string with its length cap", () => {
    expect(param("get_component", "name")).toMatchObject({
      type: "string",
      required: true,
      default: null,
      values: null,
      range: "1 to 80 characters",
    });
  });

  it("treats a parameter with a default as optional and shows the default", () => {
    expect(param("list_components", "status")).toMatchObject({
      type: "enum",
      required: false,
      default: '"documented"',
      values: ["documented", "gap", "all"],
    });
    expect(param("search_docs", "limit")).toMatchObject({
      type: "integer",
      required: false,
      default: "10",
      range: "1 to 25",
    });
  });

  it("lists enum values from the data the tool validates against", () => {
    expect(param("list_components", "group")?.values).toEqual(GROUPS.map((g) => g.id));
  });

  it("returns nothing for a tool without arguments", () => {
    expect(params("list_design_languages")).toEqual([]);
  });

  it("describes every parameter of every tool, so the docs table has no blank rows", () => {
    for (const tool of TOOLS) {
      for (const p of toolParameters(tool)) {
        expect(p.description, `${tool.name}.${p.name}`).toBeTruthy();
      }
    }
  });
});
