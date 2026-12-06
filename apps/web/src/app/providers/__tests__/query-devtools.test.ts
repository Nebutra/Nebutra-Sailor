import { describe, expect, it } from "vitest";
import { shouldRenderReactQueryDevtools } from "../../providers";

describe("React Query devtools visibility", () => {
  it("keeps devtools available on normal dashboard routes in development", () => {
    expect(shouldRenderReactQueryDevtools("/zh/workspace", "development")).toBe(true);
    expect(shouldRenderReactQueryDevtools("/en/integrations", "development")).toBe(true);
  });

  it("does not render devtools in production", () => {
    expect(shouldRenderReactQueryDevtools("/zh/workspace", "production")).toBe(false);
  });
});
