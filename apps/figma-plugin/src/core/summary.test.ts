import { describe, expect, it } from "vitest";
import vercelDark from "../__fixtures__/vercel.dark.figma.json";
import vercel from "../__fixtures__/vercel.figma.json";
import { documentOf } from "../test/harness";
import { isAlias } from "./doc";
import { summarize } from "./summary";

describe("summarize", () => {
  it("counts variables per collection and type, with modes, aliases and hidden ones", () => {
    const summary = summarize(documentOf(vercel));
    const theme = vercel.variables.filter((variable) => variable.collectionId === "theme");
    expect(summary.language).toEqual({ id: "vercel", name: "Vercel" });
    expect(summary.total).toBe(vercel.variables.length);
    expect(summary.collections.map((entry) => entry.name)).toEqual(["Base", "Theme"]);
    expect(summary.collections[1]).toEqual({
      id: "theme",
      name: "Theme",
      modes: ["Light", "Dark"],
      defaultMode: "Light",
      total: theme.length,
      byType: {
        COLOR: theme.filter((variable) => variable.resolvedType === "COLOR").length,
        FLOAT: theme.filter((variable) => variable.resolvedType === "FLOAT").length,
        STRING: theme.filter((variable) => variable.resolvedType === "STRING").length,
      },
      aliases: theme.filter((variable) => Object.values(variable.valuesByMode).some(isAlias))
        .length,
      hidden: theme.filter((variable) => variable.scopes.length === 0).length,
    });
  });

  it("groups skipped tokens by reason, the most common first", () => {
    const { skipped } = summarize(documentOf(vercel));
    expect(skipped.total).toBe(vercel.skipped.length);
    const counts = skipped.groups.map((group) => group.cssVars.length);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(skipped.groups.flatMap((group) => group.cssVars).sort()).toEqual(
      vercel.skipped.map((entry) => entry.cssVar).sort(),
    );
  });

  it("shows the one mode a single-mode file carries", () => {
    const summary = summarize(documentOf(vercelDark));
    expect(summary.collections[1]?.modes).toEqual(["Dark"]);
    expect(summary.collections[1]?.defaultMode).toBe("Dark");
  });
});
