import { describe, expect, it, vi } from "vitest";
import { buildBreadcrumbs, getDashboardNavItems } from "../dashboard-nav";

vi.mock("@nebutra/i18n/routing", () => ({
  routing: {
    locales: ["en", "zh"],
  },
}));

describe("dashboard navigation capabilities", () => {
  it("keeps Connectors and Admin in the base dashboard nav", () => {
    const hrefs = getDashboardNavItems().map((item) => item.href);
    expect(hrefs).toContain("/integrations");
    expect(hrefs).toContain("/admin");
    expect(buildBreadcrumbs("/integrations").at(-1)).toEqual({
      href: "/integrations",
      label: "Connectors",
    });
  });

  it("formats nested route breadcrumbs after stripping locale prefixes", () => {
    expect(buildBreadcrumbs("/zh/integrations").at(-1)).toEqual({
      href: "/integrations",
      label: "Connectors",
    });
    expect(buildBreadcrumbs("/en/settings/team").at(-1)).toEqual({
      href: "/settings/team",
      label: "Team",
    });
  });
});
