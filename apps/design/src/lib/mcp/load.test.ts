import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Each build is a distinct object, so identity shows whether a call rebuilt.
const build = vi.hoisted(() => vi.fn(() => ({ built: Symbol("catalog") })));
vi.mock("./catalog", () => ({ buildCatalog: build }));

const { DEV_TTL_MS, loadCatalog, resetCatalogCache } = await import("./load");

beforeEach(() => {
  build.mockClear();
  resetCatalogCache();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("loadCatalog outside production", () => {
  it("shares one build across the calls of one exchange", async () => {
    const first = await loadCatalog(1_000);
    expect(await loadCatalog(1_000 + DEV_TTL_MS - 1)).toBe(first);
    expect(build).toHaveBeenCalledTimes(1);
  });

  it("rebuilds once the build is older than the TTL, so an edit shows up", async () => {
    const first = await loadCatalog(1_000);
    const second = await loadCatalog(1_000 + DEV_TTL_MS);
    expect(second).not.toBe(first);
    expect(build).toHaveBeenCalledTimes(2);
  });

  it("does not keep a failed build", async () => {
    build.mockImplementationOnce(() => {
      throw new Error("syntax error in a guidance file");
    });
    await expect(loadCatalog(1_000)).rejects.toThrow("syntax error");
    await expect(loadCatalog(1_001)).resolves.toBeDefined();
    expect(build).toHaveBeenCalledTimes(2);
  });
});
