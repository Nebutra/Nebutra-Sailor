import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getBrandOrigin } from "@nebutra/brand/metadata-helpers";
import { encodePreset, parsePreset } from "@nebutra/tokens/preset";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MCPClient } from "../client/mcpClient";
import { InMemoryToolConsentStore } from "../consent";
import { readToolDebug } from "../debug";
import { McpHost } from "../host";
import { MCPServerRegistry } from "../registry/serverRegistry";
import { createContextServerHandlers } from "../server/contextServer";
import { createUiAgentMcpServer } from "../server/uiAgentServer";

const designOrigin = getBrandOrigin("design");

describe("tool protocol host", () => {
  it("requires manifest and per-tool consent before executing a connected server", async () => {
    const consent = new InMemoryToolConsentStore();
    const host = new McpHost({ consent });
    const traces: string[] = [];

    expect(() =>
      host.connectLocal({
        id: "unsafe",
        name: "Unsafe",
        description: "Missing manifest",
        tools: [],
        handlers: {},
      }),
    ).toThrow(/manifest/i);

    host.connectLocal({
      id: "notes",
      name: "Notes",
      description: "Tenant-scoped notes tools",
      manifest: {
        name: "notes",
        version: "1.0.0",
        scopes: ["notes:write"],
      },
      tools: [
        {
          name: "create_note",
          description: "Create a note",
          parameters: {},
        },
      ],
      handlers: {
        create_note: async (args, context) => {
          traces.push(`${context.tenantId}:${args.title}`);
          return { id: "note_1" };
        },
      },
    });

    await expect(
      host.callTool("notes:create_note", { title: "Layer 1" }, { requestId: "r1" }),
    ).resolves.toMatchObject({
      success: false,
      error: expect.stringContaining("tenant"),
    });

    const context = { requestId: "r2", tenantId: "tenant_a", userId: "user_1" };
    await expect(
      host.callTool("notes:create_note", { title: "Layer 1" }, context),
    ).resolves.toMatchObject({
      success: false,
      error: expect.stringContaining("consent"),
    });

    await consent.grant({
      tenantId: "tenant_a",
      userId: "user_1",
      serverId: "notes",
      toolName: "create_note",
      scopes: ["notes:write"],
    });

    await expect(
      host.callTool("notes:create_note", { title: "Layer 1" }, context),
    ).resolves.toMatchObject({
      success: true,
      result: { id: "note_1" },
    });
    expect(traces).toEqual(["tenant_a:Layer 1"]);
  });

  it("writes protocol debug entries for inspected calls", async () => {
    const consent = new InMemoryToolConsentStore();
    const host = new McpHost({ consent });
    host.connectLocal({
      id: "echo",
      name: "Echo",
      description: "Echo tools",
      manifest: { name: "echo", version: "1.0.0", scopes: ["echo:run"] },
      tools: [{ name: "say", description: "Say a value" }],
      handlers: {
        say: async (args) => args,
      },
    });
    await consent.grant({
      tenantId: "tenant_b",
      serverId: "echo",
      toolName: "say",
      scopes: ["echo:run"],
    });

    await host.callTool("echo:say", { text: "ok" }, { requestId: "r3", tenantId: "tenant_b" });

    await expect(readToolDebug(1)).resolves.toEqual([
      expect.objectContaining({ type: "tool_call", serverId: "echo", toolName: "say", ok: true }),
    ]);
  });
});

describe("MCP tool registry access control", () => {
  it("executes registered local tools only when tenant and plan policies pass", async () => {
    const registry = new MCPServerRegistry();
    registry.register({
      id: "tenant-tools",
      name: "Tenant tools",
      description: "Tenant-scoped local tools",
      endpoint: "local://tenant-tools",
      transport: "local",
      allowedTenants: ["tenant_allowed"],
      tools: [
        {
          name: "summarize_context",
          description: "Summarize tenant context",
          parameters: {},
        },
        {
          name: "sync_plan_data",
          description: "Sync plan-gated data",
          parameters: {},
          allowedPlans: ["PRO", "ENTERPRISE"],
        },
      ],
      handlers: {
        summarize_context: async (args, context) => ({
          args,
          tenantId: context.tenantId,
          plan: context.plan,
        }),
        sync_plan_data: async () => ({ synced: true }),
      },
    });

    const client = new MCPClient(registry);
    const freeContext = {
      requestId: "req_1",
      tenantId: "tenant_allowed",
      plan: "FREE",
    };

    await expect(
      client.executeTool("summarize_context", { topic: "billing" }, freeContext),
    ).resolves.toMatchObject({
      success: true,
      result: { args: { topic: "billing" }, tenantId: "tenant_allowed", plan: "FREE" },
    });

    expect(client.listTools(freeContext).map((tool) => tool.name)).toEqual(["summarize_context"]);

    await expect(client.executeTool("sync_plan_data", {}, freeContext)).resolves.toMatchObject({
      success: false,
      error: "Access denied to tool: sync_plan_data",
    });

    await expect(
      client.executeTool(
        "sync_plan_data",
        {},
        { requestId: "req_2", tenantId: "tenant_allowed", plan: "PRO" },
      ),
    ).resolves.toMatchObject({
      success: true,
      result: { synced: true },
    });

    await expect(
      client.executeTool(
        "summarize_context",
        {},
        { requestId: "req_3", tenantId: "tenant_blocked", plan: "ENTERPRISE" },
      ),
    ).resolves.toMatchObject({
      success: false,
      error: "Access denied to tool: summarize_context",
    });
  });
});

describe("Nebutra UI agent MCP tools", () => {
  const fixtureRoots: string[] = [];

  afterEach(() => {
    for (const root of fixtureRoots.splice(0)) {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("searches, validates, and returns migration hints from the generated UI contract", async () => {
    const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), "nebutra-ui-agent-"));
    fixtureRoots.push(fixtureRoot);
    const manifestPath = path.join(fixtureRoot, "agent-manifest.json");
    const componentDir = path.join(fixtureRoot, "agent", "components");
    fs.mkdirSync(componentDir, { recursive: true });

    const button = {
      name: "button",
      title: "Button",
      description: "Primary action primitive",
      status: "stable",
      maturity: "canonical",
      layer: "primitive",
      source: "packages/design/ui/src/primitives/button.tsx",
      href: `${designOrigin}/agent/components/button.json`,
      tags: ["canonical", "primitive"],
      package: "@nebutra/ui",
      substrate: "native",
      imports: {
        package: "@nebutra/ui/primitives",
        registry: `${designOrigin}/r/button.json`,
      },
      dependencies: { npm: ["class-variance-authority"], registry: [] },
      files: [{ path: "components/ui/button.tsx", type: "registry:ui" }],
      tokens: ["--neutral-1"],
      evidence: {
        source: true,
        docs: true,
        storybook: true,
        registry: true,
        tokens: true,
      },
      docs: {
        source: "/en/docs/components/button",
        routes: ["/en/docs/components/button"],
        lastVerified: "2026-05-21",
      },
      usage: {
        recommended: "Use package imports inside Nebutra apps.",
        antiPatterns: ["Do not import registry JSON as source of truth."],
      },
      migration: {
        requiredForBreakingChanges: true,
        codemods: [],
        hints: ["Breaking renames require a dry-run codemod entry."],
      },
    };

    fs.writeFileSync(
      manifestPath,
      JSON.stringify({
        $schema: `${designOrigin}/schemas/nebutra-ui-agent.v1.json`,
        name: "nebutra-ui-agent",
        version: 1,
        generatedAt: "2026-07-06",
        homepage: designOrigin,
        registry: `${designOrigin}/registry.json`,
        commands: [],
        rules: {
          sourceOfTruth: [],
          importPolicy: "Use package imports.",
          registryPolicy: "Registry is distribution.",
          tokenPolicy: "Tokens own CSS variables.",
        },
        components: [
          {
            name: button.name,
            title: button.title,
            description: button.description,
            status: button.status,
            maturity: button.maturity,
            layer: button.source ? button.layer : "primitive",
            source: button.source,
            href: button.href,
            tags: button.tags,
          },
        ],
      }),
    );
    fs.writeFileSync(path.join(componentDir, "button.json"), JSON.stringify(button));

    const serverConfig = createUiAgentMcpServer();
    expect(serverConfig.manifest?.homepage).toBe(designOrigin);

    const registry = new MCPServerRegistry();
    registry.register(serverConfig);
    const client = new MCPClient(registry);
    const context = { requestId: "ui_1" };

    expect(client.listTools(context).map((tool) => tool.name)).toEqual(
      expect.arrayContaining([
        "nebutra_ui_search_components",
        "nebutra_ui_get_component",
        "nebutra_ui_validate_component",
        "nebutra_ui_get_migration_hints",
      ]),
    );

    await expect(
      client.executeTool(
        "nebutra_ui_search_components",
        { query: "button", limit: 1, manifestPath },
        context,
      ),
    ).resolves.toMatchObject({
      success: true,
      result: {
        items: [expect.objectContaining({ name: "button" })],
      },
    });

    await expect(
      client.executeTool(
        "nebutra_ui_validate_component",
        { name: "button", manifestPath },
        context,
      ),
    ).resolves.toMatchObject({
      success: true,
      result: { name: "button", valid: true },
    });

    await expect(
      client.executeTool(
        "nebutra_ui_get_migration_hints",
        { name: "button", manifestPath },
        context,
      ),
    ).resolves.toMatchObject({
      success: true,
      result: {
        component: "button",
        dryRun: true,
        hints: expect.arrayContaining([expect.stringMatching(/breaking/i)]),
      },
    });

    // Zero-config built-in CATALOG fallback when no manifestPath is provided
    await expect(
      client.executeTool(
        "nebutra_ui_search_components",
        { query: "button", limit: 1, root: fixtureRoot },
        context,
      ),
    ).resolves.toMatchObject({
      success: true,
      result: {
        items: [expect.objectContaining({ name: "button" })],
      },
    });
  });
});

describe("context server handlers", () => {
  const tempRoots: string[] = [];
  const originalToken = process.env.NEBUTRA_TOKEN;
  const originalApiUrl = process.env.NEBUTRA_API_URL;

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    if (originalToken === undefined) delete process.env.NEBUTRA_TOKEN;
    else process.env.NEBUTRA_TOKEN = originalToken;
    if (originalApiUrl === undefined) delete process.env.NEBUTRA_API_URL;
    else process.env.NEBUTRA_API_URL = originalApiUrl;
    for (const root of tempRoots.splice(0)) {
      fs.rmSync(root, { recursive: true, force: true });
    }
    fs.rmSync(path.join(process.cwd(), ".nebutra"), { recursive: true, force: true });
  });

  it("lists project resources and returns non-placeholder project structure", async () => {
    const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), "nebutra-mcp-"));
    tempRoots.push(projectRoot);
    fs.mkdirSync(path.join(projectRoot, "apps", "web", "src", "app", "dashboard"), {
      recursive: true,
    });
    fs.mkdirSync(path.join(projectRoot, "packages", "platform", "db", "prisma"), {
      recursive: true,
    });
    fs.writeFileSync(path.join(projectRoot, "nebutra.config.json"), '{"features":["mcp"]}');
    fs.writeFileSync(
      path.join(projectRoot, "packages", "platform", "db", "prisma", "schema.prisma"),
      "model User { id String @id }",
    );

    const handlers = createContextServerHandlers(projectRoot);
    const resources = await handlers.listResources();
    expect(resources.resources.map((resource) => resource.uri)).toContain(
      "file:///nebutra.config.json",
    );

    const structure = await handlers.callTool({
      name: "get_project_structure",
      arguments: {},
    });
    expect(structure.content[0]?.text).toContain("apps/web/src/app/dashboard");
    expect(structure.content[0]?.text).not.toContain("Apps dir not found");

    await expect(
      handlers.readResource({ uri: "file:///prisma/schema.prisma" }),
    ).resolves.toMatchObject({
      contents: [{ text: "model User { id String @id }" }],
    });
  });

  it("handles studio_pull factory deletion, brand.json conflict, and studio_list via NEBUTRA_TOKEN", async () => {
    const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), "nebutra-mcp-studio-"));
    tempRoots.push(projectRoot);
    const tokensDir = path.join(projectRoot, "packages", "design", "tokens");
    fs.mkdirSync(tokensDir, { recursive: true });
    fs.writeFileSync(path.join(tokensDir, "package.json"), "{}");

    const handlers = createContextServerHandlers(projectRoot);
    const listedTools = await handlers.listTools();
    expect(listedTools.tools.map((t) => t.name)).toContain("studio_list");

    const pullLinear = await handlers.callTool({
      name: "studio_pull",
      arguments: { preset: { base: "linear" } },
    });
    expect((pullLinear as { isError?: boolean }).isError).toBeUndefined();
    const presetPath = path.join(tokensDir, "project", "preset");
    expect(fs.existsSync(presetPath)).toBe(true);
    expect(fs.readFileSync(presetPath, "utf-8").trim()).toBe(encodePreset({ base: "linear" }));
    expect(parsePreset(fs.readFileSync(presetPath, "utf-8"))).toEqual({ base: "linear" });

    const pullFactory = await handlers.callTool({
      name: "studio_pull",
      arguments: { preset: { base: "factory" } },
    });
    expect((pullFactory as { isError?: boolean }).isError).toBeUndefined();
    expect(fs.existsSync(presetPath)).toBe(false);
    expect(JSON.parse(pullFactory.content[0]?.text ?? "{}").code).toBeNull();

    // Hand-authored brand.json conflict
    fs.mkdirSync(path.join(tokensDir, "project"), { recursive: true });
    fs.writeFileSync(path.join(tokensDir, "project", "brand.json"), "{}");
    const conflictRes = await handlers.callTool({
      name: "studio_pull",
      arguments: { preset: { base: "linear" } },
    });
    expect((conflictRes as { isError?: boolean }).isError).toBe(true);
    expect(conflictRes.content[0]?.text).toContain("brand.json");

    // studio_list without NEBUTRA_TOKEN
    delete process.env.NEBUTRA_TOKEN;
    const unauthList = await handlers.callTool({
      name: "studio_list",
      arguments: {},
    });
    expect((unauthList as { isError?: boolean }).isError).toBe(true);
    expect(unauthList.content[0]?.text).toContain("NEBUTRA_TOKEN");

    // studio_list with NEBUTRA_TOKEN
    process.env.NEBUTRA_TOKEN = "tok_mcp_123";
    process.env.NEBUTRA_API_URL = "http://localhost:4100";
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          presets: [
            {
              id: "p1",
              name: "Saved Linear",
              code: "linear",
              source: "studio",
              updatedAt: "2026-10-01T00:00:00Z",
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchSpy);

    const authList = await handlers.callTool({
      name: "studio_list",
      arguments: {},
    });
    expect((authList as { isError?: boolean }).isError).toBeUndefined();
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://localhost:4100/api/v1/studio/presets",
      expect.objectContaining({
        headers: expect.objectContaining({ authorization: "Bearer tok_mcp_123" }),
      }),
    );
    expect(JSON.parse(authList.content[0]?.text ?? "{}")).toEqual({
      presets: [
        {
          id: "p1",
          name: "Saved Linear",
          code: "linear",
          source: "studio",
          updatedAt: "2026-10-01T00:00:00Z",
        },
      ],
    });
  });
});
