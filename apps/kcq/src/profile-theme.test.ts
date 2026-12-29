// @vitest-environment jsdom
/** Account and workbench pages use the same scoped theme preference. */
import { scopedPersistenceName } from "@363045841yyt/klinechart-core/persistence-scope";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { initialChartThemeSetting, initializeProfileTheme } from "./profile-theme";

const key = scopedPersistenceName("@363045841yyt/klinechart/appearance");
beforeEach(() => {
  // Node 26 can expose an unavailable localStorage getter in jsdom. Use the DOM storage implementation.
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const storage = frame.contentWindow?.localStorage;
  if (!storage) throw new Error("The DOM did not provide storage.");
  vi.stubGlobal("localStorage", storage);
});
afterEach(() => {
  window.localStorage.removeItem(key);
  document.querySelector("iframe")?.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.removeAttribute("style");
  document.documentElement.removeAttribute("style");
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.classList.remove("dark");
});

it("reads workspace appearance without mutating storage", async () => {
  window.localStorage.setItem(key, "dark");
  const write = vi.spyOn(window.localStorage, "setItem");
  await initializeProfileTheme();
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(document.documentElement.style.colorScheme).toBe("dark");
  expect(document.body.style.getPropertyValue("--klc-color-ui-background")).not.toBe("");
  expect(write).not.toHaveBeenCalled();
});

it.each([true, false])("resolves system appearance when dark preference is %s", async (matches) => {
  window.localStorage.setItem(key, "auto");
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches }));
  await initializeProfileTheme();
  expect(document.documentElement.style.colorScheme).toBe(matches ? "dark" : "light");
  expect(document.documentElement.classList.contains("dark")).toBe(matches);
});

it("falls back to the public theme preference or system mode when no layout is saved yet", async () => {
  expect(initialChartThemeSetting({ getItem: () => null })).toBe("auto");
  expect(initialChartThemeSetting({ getItem: () => "light" })).toBe("light");
  expect(initialChartThemeSetting({ getItem: () => "dark" })).toBe("dark");

  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false }));
  await initializeProfileTheme();
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(document.documentElement.style.colorScheme).toBe("light");
  expect(document.documentElement.classList.contains("dark")).toBe(false);
});
