import { describe, expect, it } from "vitest";
import {
  ECOSYSTEM,
  ECOSYSTEM_PRODUCTS,
  ecosystemItem,
  mcpTools,
  readMcpReply,
  tabLabel,
} from "@/lib/ecosystem";
import { navSections } from "@/lib/nav";
import { registryItemNames, SYSTEM_VERSION } from "@/lib/templates-registry";

describe("ecosystem data", () => {
  it("has one entry per id", () => {
    const ids = ECOSYSTEM.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("links everything live and nothing planned", () => {
    for (const item of ECOSYSTEM) {
      if (item.status === "planned") expect(item.href, item.id).toBeUndefined();
      if (item.status === "live") expect(item.href, item.id).toBeTruthy();
    }
  });

  it("gives every status a reason", () => {
    for (const item of ECOSYSTEM) {
      expect(item.summary.length, item.id).toBeGreaterThan(20);
      expect(item.basis.length, item.id).toBeGreaterThan(20);
    }
  });

  it("only links pages of this site that the navigation can reach", () => {
    const reachable = new Set(navSections().flatMap((section) => section.items.map((i) => i.href)));
    for (const item of ECOSYSTEM) {
      if (!item.href || item.external) continue;
      expect(reachable.has(item.href), `${item.id} → ${item.href}`).toBe(true);
    }
  });

  it("holds this round's statuses until the lead reconciles them", () => {
    expect(ecosystemItem("mcp").status).toBe("beta");
    expect(ecosystemItem("mcp").href).toBe("/develop/mcp");
    expect(ecosystemItem("mcp").basis).toMatch(/\/mcp/);
    expect(ecosystemItem("mcp").basis).toMatch(/read-only/);
    expect(ecosystemItem("templates").status).toBe("beta");
    expect(ecosystemItem("templates").href).toBe("/templates");
    expect(ecosystemItem("token-export").status).toBe("beta");
    expect(ecosystemItem("token-export").href).toBe("/tokens/export");
    expect(ecosystemItem("figma").status).toBe("planned");
  });

  it("says what was checked of the templates registry, and that it waits on the release", () => {
    const { basis, status } = ecosystemItem("templates");
    expect(status).toBe("beta");
    // The item count is the registry's own: the frame plus every template.
    expect(basis).toContain(`shadcn view on all ${registryItemNames().length} items`);
    expect(basis).toContain(`${SYSTEM_VERSION} release-candidate packages with tsc clean`);
    expect(basis).toMatch(
      new RegExp(`not live until @nebutra/ui, icons and tokens ${SYSTEM_VERSION} are on npm`, "i"),
    );
  });

  it("lists the Figma plugin as beta, ahead of the Figma library it does not replace", () => {
    const plugin = ecosystemItem("figma-plugin");
    expect(plugin.status).toBe("beta");
    expect(plugin.href).toBe("/develop/figma");
    expect(plugin.audience).toEqual(["design", "develop"]);
    expect(plugin.basis).toMatch(/not yet run in Figma or listed in the Community/);
    const ids = ECOSYSTEM.map((item) => item.id);
    expect(ids.indexOf("figma-plugin")).toBe(ids.indexOf("figma") - 1);
    expect(ecosystemItem("figma").basis).toBe(
      "Not started: there is no Figma file. The Figma plugin imports variables into your own file; components are not covered.",
    );
  });
});

describe("ECOSYSTEM_PRODUCTS", () => {
  it("is the tabbed set, in order, and every one of them can be opened", () => {
    expect([...ECOSYSTEM_PRODUCTS]).toEqual([
      "studio",
      "palette",
      "icons",
      "motion-lab",
      "templates",
      "mcp",
      "token-export",
    ]);
    for (const id of ECOSYSTEM_PRODUCTS) {
      const item = ecosystemItem(id);
      expect(item.status, id).not.toBe("planned");
      expect(item.tagline, id).toBeTruthy();
    }
  });

  it("labels a tab with the short name when there is one", () => {
    expect(tabLabel(ecosystemItem("mcp"))).toBe("MCP server");
    expect(tabLabel(ecosystemItem("studio"))).toBe("Studio");
    expect(tabLabel(ecosystemItem("palette"))).toBe("Palette");
    for (const id of ECOSYSTEM_PRODUCTS) {
      expect(tabLabel(ecosystemItem(id)).length, id).toBeLessThanOrEqual(14);
    }
  });
});

describe("readMcpReply", () => {
  const tools = { tools: [{ name: "get_component", description: "One component" }] };

  it("reads a plain JSON reply", () => {
    const body = JSON.stringify({ jsonrpc: "2.0", id: 2, result: tools });
    expect(readMcpReply(body, "application/json", 2)).toEqual({ ok: true, result: tools });
  });

  it("reads the matching message out of an event stream", () => {
    const body = [
      "event: message",
      `data: ${JSON.stringify({ jsonrpc: "2.0", method: "notifications/progress" })}`,
      "",
      "event: message",
      `data: ${JSON.stringify({ jsonrpc: "2.0", id: 2, result: tools })}`,
      "",
      "",
    ].join("\n");
    expect(readMcpReply(body, "text/event-stream; charset=utf-8", 2)).toEqual({
      ok: true,
      result: tools,
    });
  });

  it("passes a JSON-RPC error through as the reason", () => {
    const body = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      error: { code: -32601, message: "Method not found" },
    });
    expect(readMcpReply(body, "application/json", 1)).toEqual({
      ok: false,
      error: "Method not found (-32601)",
    });
  });

  it("says so when the body is not a reply to this request", () => {
    expect(readMcpReply("<!DOCTYPE html>", "text/html", 1)).toEqual({
      ok: false,
      error: "The reply was not JSON-RPC.",
    });
    const other = JSON.stringify({ jsonrpc: "2.0", id: 9, result: {} });
    expect(readMcpReply(other, "application/json", 1).ok).toBe(false);
  });
});

describe("mcpTools", () => {
  it("keeps tools with a name and drops anything else", () => {
    expect(
      mcpTools({
        tools: [{ name: "search", description: "Find" }, { name: "" }, { description: "x" }, 4],
      }),
    ).toEqual([{ name: "search", description: "Find" }]);
    expect(mcpTools(null)).toEqual([]);
    expect(mcpTools({ tools: "no" })).toEqual([]);
  });
});
