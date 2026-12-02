import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  checkForUpdate,
  fetchLatestVersion,
  printUpdateNotification,
} from "../src/utils/update-notifier.js";

describe("update notifier", () => {
  let tempXdgDir: string;
  const originalXdg = process.env.XDG_CONFIG_HOME;

  beforeEach(async () => {
    tempXdgDir = join(tmpdir(), `nebutra-update-test-${randomBytes(6).toString("hex")}`);
    await mkdir(tempXdgDir, { recursive: true });
    process.env.XDG_CONFIG_HOME = tempXdgDir;
  });

  afterEach(async () => {
    if (originalXdg === undefined) {
      delete process.env.XDG_CONFIG_HOME;
    } else {
      process.env.XDG_CONFIG_HOME = originalXdg;
    }
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    await rm(tempXdgDir, { recursive: true, force: true });
  });

  it("clears the update-check timeout when fetch fails before the deadline", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    await expect(fetchLatestVersion()).resolves.toBeNull();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("writes the update box to stderr and never stdout", () => {
    const stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    const stdoutSpy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);

    printUpdateNotification({
      currentVersion: "0.6.3",
      latestVersion: "0.7.0",
      isUpdate: true,
    });

    expect(stderrSpy).toHaveBeenCalledTimes(1);
    const rendered = String(stderrSpy.mock.calls[0]?.[0] ?? "");
    expect(rendered).toContain("Update available: 0.6.3 → 0.7.0");
    expect(rendered).toContain("npm i -g nebutra");
    expect(stdoutSpy).not.toHaveBeenCalled();
  });

  it("clamps padding so long pre-release version strings never throw RangeError", () => {
    const stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);

    expect(() =>
      printUpdateNotification({
        currentVersion: "4.0.1-canary.20261202.0001.extremely-long-tag",
        latestVersion: "4.0.2-canary.20261202.0002.extremely-long-tag",
        isUpdate: true,
      }),
    ).not.toThrow();

    expect(stderrSpy).toHaveBeenCalledTimes(1);
    const rendered = String(stderrSpy.mock.calls[0]?.[0] ?? "");
    expect(rendered).toContain("4.0.1-canary.20261202.0001.extremely-long-tag");
  });

  it("caches update check metadata inside getConfigDir() instead of ~/.nebutra", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ "dist-tags": { latest: "9.9.9" } }),
      }),
    );

    const info = await checkForUpdate("0.6.3");
    expect(info).toEqual({
      currentVersion: "0.6.3",
      latestVersion: "9.9.9",
      isUpdate: true,
    });

    const expectedCachePath = join(tempXdgDir, "nebutra", "update-check.json");
    expect(existsSync(expectedCachePath)).toBe(true);
    const cached = JSON.parse(readFileSync(expectedCachePath, "utf8")) as {
      latestVersion: string;
    };
    expect(cached.latestVersion).toBe("9.9.9");
  });
});
