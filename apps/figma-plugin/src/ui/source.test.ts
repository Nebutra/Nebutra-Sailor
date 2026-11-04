import { describe, expect, it } from "vitest";
import index from "../__fixtures__/index.json";
import { describeFailure, exportUrl, figmaFileName, hasFile, parseIndex } from "./source";

const PRODUCTION = "https://design.example.com";
const LOCAL = "http://localhost:3109";

describe("figmaFileName", () => {
  it("follows the export's file names", () => {
    expect(figmaFileName("vercel", "both")).toBe("vercel.figma.json");
    expect(figmaFileName("vercel", "light")).toBe("vercel.light.figma.json");
    expect(figmaFileName("linear", "dark")).toBe("linear.dark.figma.json");
  });
});

describe("exportUrl", () => {
  it("joins an origin and a file under /tokens/export", () => {
    expect(exportUrl(`${PRODUCTION}/`, "index.json")).toBe(
      `${PRODUCTION}/tokens/export/index.json`,
    );
    expect(exportUrl(LOCAL, "vercel.figma.json")).toBe(`${LOCAL}/tokens/export/vercel.figma.json`);
  });
});

describe("parseIndex", () => {
  it("reads the languages and the Figma files the site serves", () => {
    const parsed = parseIndex(index);
    expect(parsed?.languages.map((language) => language.id)).toEqual(
      index.languages.map((language) => language.id),
    );
    expect(parsed?.languages[0]).toEqual({
      id: "factory",
      name: "Nebutra Factory",
      defaultMode: "dark",
    });
    expect(parsed && hasFile(parsed, "vercel", "both")).toBe(true);
    expect(parsed && hasFile(parsed, "vercel", "dark")).toBe(true);
    expect(parsed && hasFile(parsed, "nope", "dark")).toBe(false);
  });

  it("drops a language with no Figma file and rejects what is not an index", () => {
    const onlyCss = { ...index, files: index.files.filter((file) => file.language !== "vercel") };
    expect(parseIndex(onlyCss)?.languages.map((language) => language.id)).not.toContain("vercel");
    expect(parseIndex({ languages: "x" })).toBeNull();
    expect(parseIndex(null)).toBeNull();
  });
});

describe("describeFailure", () => {
  it("says the site does not serve the export when it answers with an error", () => {
    expect(describeFailure(PRODUCTION, { status: 530 })).toBe(
      "design.example.com does not serve the token export (HTTP 530). Use Local dev with the design site running, or load a file.",
    );
  });

  it("tells you how to start the local site when it cannot be reached", () => {
    expect(describeFailure(LOCAL, { error: new TypeError("Failed to fetch") })).toMatch(
      /^Could not reach localhost:3109\. Start the design site with `pnpm --filter @nebutra\/design dev`/,
    );
    expect(describeFailure(PRODUCTION, { error: new TypeError("Failed to fetch") })).toMatch(
      /^Could not reach design\.example\.com\. Check your connection/,
    );
  });

  it("names the export as a cause when a remote site fails without an answer", () => {
    // An error page without CORS headers fails like a lost connection inside the plugin's iframe.
    expect(describeFailure(PRODUCTION, { error: new TypeError("Failed to fetch") })).toBe(
      "Could not reach design.example.com. Check your connection; if you are online, the site may not serve the token export yet. Use Local dev with the design site running, or load a file.",
    );
  });

  it("reports a file that is not JSON", () => {
    expect(describeFailure(LOCAL, { invalid: "Unexpected token <" })).toMatch(/not JSON/);
  });
});
