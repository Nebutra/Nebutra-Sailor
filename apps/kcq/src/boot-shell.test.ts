// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderBootError, syncBootRoute } from "./boot-shell";
import { glyphPath } from "./public/brand/glyph";

afterEach(() => {
  document.body.replaceChildren();
  delete document.documentElement.dataset.kcqRoute;
});

describe("KCQ boot shell", () => {
  it("adapts index.html's pre-rendered boot shell for the profile route", () => {
    const html = readFileSync(resolve(import.meta.dirname, "../index.html"), "utf8");
    const bodyMatch = html.match(/<body>([\s\S]*?)<script/)?.[1] ?? "";
    document.body.innerHTML = bodyMatch;

    syncBootRoute("/app", document);
    expect(document.documentElement.dataset.kcqRoute).toBe("workbench");
    expect(screen.getByRole("status").textContent).toBe("正在加载工作台");

    syncBootRoute("/settings/profile", document);
    expect(document.documentElement.dataset.kcqRoute).toBe("profile");
    expect(screen.getByRole("status").textContent).toBe("正在加载个人资料");
  });

  it("renders a framed recovery card with canonical retry and home actions", () => {
    const root = document.createElement("div");
    root.id = "app";
    document.body.append(root);
    const onRetry = vi.fn();

    renderBootError(root, new Error("登录状态验证失败，请刷新后重试。"), {
      pathname: "/app",
      onRetry,
    });

    expect(root.querySelector(".boot-shell--error")).not.toBeNull();
    expect(root.querySelector("svg path")?.getAttribute("d")).toBe(glyphPath());
    expect(screen.getByRole("heading", { name: "无法打开研究工作台" })).toBeDefined();
    expect(screen.getByRole("alert").textContent).toBe("登录状态验证失败，请刷新后重试。");

    const retry = screen.getByRole("button", { name: "重新加载" });
    retry.click();
    expect(onRetry).toHaveBeenCalledOnce();

    const home = screen.getByRole("link", { name: "返回首页" });
    expect(home.getAttribute("href")).toBe("/home");
  });

  it("falls back to a generic KCQ message for non-Error rejections on profile", () => {
    const root = document.createElement("div");
    document.body.append(root);

    renderBootError(root, "unexpected", { pathname: "/settings/profile" });
    expect(document.documentElement.dataset.kcqRoute).toBe("profile");
    expect(screen.getByRole("heading", { name: "无法打开个人资料" })).toBeDefined();
    expect(screen.getByRole("alert").textContent).toBe("无法打开 KCQ。");
  });
});
