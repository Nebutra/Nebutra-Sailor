import { beforeAll, describe, expect, it } from "vitest";
import { COMPONENTS } from "@/lib/components/registry";
import { loadCatalog } from "@/lib/mcp/load";
import { componentMarkdown } from "@/lib/mcp/markdown";
import type { Catalog } from "@/lib/mcp/schema";
import { SITE_ORIGIN } from "@/lib/site";
import * as route from "./route";

async function get(slug: string) {
  return route.GET(new Request(`http://localhost:3109/components/${slug}/markdown`), {
    params: Promise.resolve({ slug }),
  });
}

let catalog: Catalog;

// The catalog is built live outside production, which runs the TypeScript
// checker over the ui source once; every request below reuses that build.
beforeAll(async () => {
  catalog = await loadCatalog();
}, 120_000);

describe("/components/[slug]/markdown", () => {
  it("prerenders one file per component page, and nothing else", () => {
    expect(route.dynamicParams).toBe(false);
    expect(route.generateStaticParams()).toEqual(COMPONENTS.map(({ slug }) => ({ slug })));
  });

  it("serves the page as the same Markdown the MCP resource returns", async () => {
    const response = await get("button");
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    const body = await response.text();
    expect(body.startsWith("# Button\n")).toBe(true);
    const doc = catalog.components.find((component) => component.slug === "button");
    expect(doc).toBeDefined();
    expect(body).toBe(componentMarkdown(doc as NonNullable<typeof doc>));
  });

  it("is cacheable, fetchable from anywhere, and names the page as canonical", async () => {
    const response = await get("dialog");
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600, s-maxage=86400");
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(response.headers.get("Link")).toBe(
      `<${SITE_ORIGIN}/components/dialog>; rel="canonical"`,
    );
  });

  it("never reads the request, so the build can prerender it", async () => {
    const request = new Request("http://localhost:3109/components/button/markdown");
    Object.defineProperty(request, "url", {
      get() {
        throw new Error("read request.url");
      },
    });
    const response = await route.GET(request, { params: Promise.resolve({ slug: "button" }) });
    expect(response.status).toBe(200);
  });

  it("is a 404 for anything that is not a component page", async () => {
    for (const slug of ["nope", "Button", "button.md", "__proto__", "", "../button"]) {
      const response = await get(slug);
      expect(response.status, slug).toBe(404);
      expect(response.headers.get("Content-Type"), slug).toBe("text/plain; charset=utf-8");
    }
  });
});
