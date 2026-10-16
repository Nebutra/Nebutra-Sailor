import { describe, expect, it } from "vitest";
import { shouldRenderReactQueryDevtools } from "../../providers";

describe("React Query devtools visibility", () => {
  it("is opt-in in development (NEXT_PUBLIC_REACT_QUERY_DEVTOOLS=1)", () => {
    expect(shouldRenderReactQueryDevtools("/zh/workspace", "development", "1")).toBe(true);
    expect(shouldRenderReactQueryDevtools("/zh/workspace", "development", undefined)).toBe(false);
  });

  it("hides the floating devtools badge on the Startup OS workbench", () => {
    expect(shouldRenderReactQueryDevtools("/zh/startup-os", "development", "1")).toBe(false);
    expect(shouldRenderReactQueryDevtools("/en/startup-os/project_1", "development", "1")).toBe(
      false,
    );
  });

  it("does not render devtools in production", () => {
    expect(shouldRenderReactQueryDevtools("/zh/workspace", "production", "1")).toBe(false);
  });
});
