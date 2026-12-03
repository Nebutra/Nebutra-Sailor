/**
 * Display-data tests for theme-token-data.
 *
 * Theme application is covered by preset-carrier.test.ts.
 */

import { describe, expect, it } from "vitest";
import { channelsToCss } from "../theme-token-data";

describe("channelsToCss", () => {
  it("wraps HSL channel triples the way consumers do", () => {
    expect(channelsToCss("222.8 85% 55.7%", "transparent")).toBe("hsl(222.8 85% 55.7%)");
  });

  it("passes complete colors through untouched", () => {
    expect(channelsToCss("#fff7ed", "transparent")).toBe("#fff7ed");
    expect(channelsToCss("oklch(0.98 0 0)", "transparent")).toBe("oklch(0.98 0 0)");
    expect(channelsToCss("rgb(10 10 10)", "transparent")).toBe("rgb(10 10 10)");
    expect(channelsToCss("hsl(200 50% 60%)", "transparent")).toBe("hsl(200 50% 60%)");
  });

  it("falls back when the value is absent", () => {
    expect(channelsToCss(undefined, "transparent")).toBe("transparent");
    expect(channelsToCss("   ", "transparent")).toBe("transparent");
  });
});
