import { afterEach, describe, expect, it, vi } from "vitest";
import { SITE_ORIGIN } from "@/lib/site";
import { registryRouteFiles } from "@/lib/templates-registry";
import * as route from "./route";

async function get(item: string, origin = "http://localhost:3109") {
  return route.GET(new Request(`${origin}/r/${item}`), { params: Promise.resolve({ item }) });
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/r/[item]", () => {
  it("prerenders the index and every item, and nothing else", () => {
    expect(route.dynamicParams).toBe(false);
    expect(route.generateStaticParams()).toEqual(registryRouteFiles().map((item) => ({ item })));
  });

  it("never reads the request outside next dev, so the build can prerender it", async () => {
    const request = new Request("http://localhost:3109/r/search-table.json");
    Object.defineProperty(request, "url", {
      get() {
        throw new Error("read request.url");
      },
    });
    const params = Promise.resolve({ item: "search-table.json" });
    expect((await route.GET(request, { params })).status).toBe(200);
  });

  it("serves the index and an item as JSON anyone may fetch, cached like the landing registry", async () => {
    for (const item of ["registry.json", "search-table.json", "app-frame.json"]) {
      const response = await get(item);
      expect(response.status, item).toBe(200);
      expect(response.headers.get("Content-Type"), item).toMatch(/^application\/json/);
      expect(response.headers.get("Access-Control-Allow-Origin"), item).toBe("*");
      expect(response.headers.get("Cache-Control"), item).toBe(
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      );
    }
    const index = (await (await get("registry.json")).json()) as { items: unknown[] };
    expect(index.items).toHaveLength(registryRouteFiles().length - 1);
  });

  it("is a 404 for anything that is not an item", async () => {
    for (const item of [
      "nope.json",
      "search-table",
      "search-table.txt",
      "__proto__.json",
      ".json",
    ]) {
      expect((await get(item)).status, item).toBe(404);
    }
  });

  it("points item URLs at the site, and at the dev server under next dev", async () => {
    const frame = (body: { registryDependencies?: string[] }) => body.registryDependencies?.[0];
    expect(frame(await (await get("search-table.json")).json())).toBe(
      `${SITE_ORIGIN}/r/app-frame.json`,
    );
    vi.stubEnv("NODE_ENV", "development");
    expect(frame(await (await get("search-table.json")).json())).toBe(
      "http://localhost:3109/r/app-frame.json",
    );
  });
});
