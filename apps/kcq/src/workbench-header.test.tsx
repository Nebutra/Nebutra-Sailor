// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dicebearAvatarUrl } from "./identity-avatar";
import { WorkbenchHeader, workspaceMonogram } from "./workbench-header";

afterEach(cleanup);

describe("WorkbenchHeader", () => {
  it("computes crisp single-script monograms without mixing Latin and CJK", () => {
    expect(workspaceMonogram("Alpha 量化研究")).toBe("A");
    expect(workspaceMonogram("Tseka Luk")).toBe("TL");
    expect(workspaceMonogram("全球宏观策略组")).toBe("全");
  });

  it("generates deterministic local DiceBear Glass SVG data URIs without external network URLs", () => {
    const first = dicebearAvatarUrl("tseka@nebutra.com");
    const second = dicebearAvatarUrl("  TSEKA@nebutra.com ");
    const other = dicebearAvatarUrl("alpha");
    expect(first.startsWith("data:image/svg+xml;utf8,")).toBe(true);
    expect(first).toBe(second);
    expect(first).not.toBe(other);
  });

  it("renders a compact circular corner trigger and opens the TradingView-style menu", async () => {
    const onHelp = vi.fn();
    render(
      <WorkbenchHeader
        context={null}
        busy={false}
        signInUrl="/sign-in"
        onSwitch={vi.fn()}
        onSignOut={vi.fn()}
        onHelp={onHelp}
      />,
    );
    const trigger = screen.getByRole("button", { name: "账户与工作区菜单" });
    const img = trigger.querySelector("img");
    expect(img?.getAttribute("src")).toBe(dicebearAvatarUrl("nebutra-guest"));

    trigger.focus();
    fireEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole("menu")).toBeTruthy());
    expect(screen.getByRole("menuitem", { name: /登录 Nebutra/ })).toBeTruthy();

    fireEvent.click(screen.getByRole("menuitem", { name: "接入外部 AI (MCP)" }));
    expect(onHelp).toHaveBeenCalledWith("mcp", trigger);
  });

  it("renders deterministic DiceBear Glass avatar and workspace switcher for signed-in members", async () => {
    const onSwitch = vi.fn(async () => undefined);
    const onSignOut = vi.fn(async () => undefined);
    render(
      <WorkbenchHeader
        context={{
          user: { id: "u-1", name: "Tseka Luk", email: "tseka@nebutra.com", image: null },
          activeWorkspaceId: "ws-quant",
          workspaces: [{ id: "ws-quant", name: "Alpha 量化组", slug: "alpha", image: null }],
        }}
        busy={false}
        signInUrl="/sign-in"
        onSwitch={onSwitch}
        onSignOut={onSignOut}
      />,
    );
    const trigger = screen.getByRole("button", { name: "账户与工作区菜单" });
    const img = trigger.querySelector("img");
    expect(img?.getAttribute("src")).toBe(dicebearAvatarUrl("alpha"));

    fireEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole("menu")).toBeTruthy());
    expect(screen.getByText("Tseka Luk")).toBeTruthy();
    expect(screen.getByText("tseka@nebutra.com")).toBeTruthy();

    fireEvent.click(screen.getByRole("menuitem", { name: "个人工作区" }));
    expect(onSwitch).toHaveBeenCalledWith(null);
  });
});
