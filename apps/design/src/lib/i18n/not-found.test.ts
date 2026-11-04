import { describe, expect, it } from "vitest";
import { localeFromPath } from "./locale";
import { notFoundStatus } from "./not-found";

describe("notFoundStatus", () => {
  it("keeps the English 404 copy and links home", () => {
    expect(notFoundStatus("en")).toEqual({
      code: "Error 404",
      title: "We couldn't find that page.",
      description: "The address may be mistyped, or the page has moved.",
      primaryAction: { label: "Go home", href: "/" },
    });
  });

  it("reads Chinese under /zh and links to the Chinese home page", () => {
    const status = notFoundStatus(localeFromPath("/zh/nope"));
    expect(status.title).toBe("找不到这个页面。");
    expect(status.primaryAction).toEqual({ label: "返回首页", href: "/zh" });
  });
});
