import type { PrismaClient } from "@nebutra/db";
import { describe, expect, it, vi } from "vitest";
import { PrismaWebhookStateStore } from "./webhook-state.repository";

function createMockPrisma() {
  const endpoints = new Map<string, Record<string, unknown>>();
  const messages = new Map<string, Record<string, unknown>>();
  const attempts = new Map<string, Record<string, unknown>>();

  const prisma = {
    outboundWebhookEndpoint: {
      upsert: vi.fn(async ({ where, create, update }) => {
        const existing = endpoints.get(where.id);
        const now = new Date();
        const row = existing
          ? { ...existing, ...update, updatedAt: now }
          : { ...create, updatedAt: now };
        endpoints.set(where.id, row);
        return row;
      }),
      findUnique: vi.fn(async ({ where }) => endpoints.get(where.id) ?? null),
      deleteMany: vi.fn(async ({ where }) => {
        const deleted = endpoints.delete(where.id) ? 1 : 0;
        return { count: deleted };
      }),
      findMany: vi.fn(async ({ where }) =>
        Array.from(endpoints.values()).filter((r) => r.tenantId === where.tenantId),
      ),
    },
    outboundWebhookMessage: {
      upsert: vi.fn(async ({ where, create, update }) => {
        const existing = messages.get(where.id);
        const row = existing ? { ...existing, ...update } : { ...create };
        messages.set(where.id, row);
        return row;
      }),
      findUnique: vi.fn(async ({ where }) => messages.get(where.id) ?? null),
    },
    outboundWebhookAttempt: {
      upsert: vi.fn(async ({ where, create, update }) => {
        const existing = attempts.get(where.id);
        const row = existing ? { ...existing, ...update } : { ...create };
        attempts.set(where.id, row);
        return row;
      }),
      findMany: vi.fn(async ({ where }) =>
        Array.from(attempts.values()).filter((r) => r.messageId === where.messageId),
      ),
    },
  };

  return { prisma: prisma as unknown as PrismaClient, endpoints, messages, attempts };
}

describe("PrismaWebhookStateStore", () => {
  it("persists, reads, lists, updates, and deletes webhook endpoints by tenant", async () => {
    const { prisma } = createMockPrisma();
    const store = new PrismaWebhookStateStore(prisma);

    const createdAt = "2026-12-06T12:00:00.000Z";
    await store.saveEndpoint({
      id: "whe_1",
      tenantId: "tenant_a",
      url: "https://example.com/hook",
      secret: "whsec_secret",
      eventTypes: ["invoice.paid"],
      active: true,
      createdAt,
      metadata: { label: "Billing" },
    });

    const fetched = await store.getEndpoint("whe_1");
    expect(fetched).toEqual({
      id: "whe_1",
      tenantId: "tenant_a",
      url: "https://example.com/hook",
      secret: "whsec_secret",
      eventTypes: ["invoice.paid"],
      active: true,
      createdAt,
      metadata: { label: "Billing" },
    });

    await store.saveEndpoint({
      id: "whe_2",
      tenantId: "tenant_b",
      url: "https://other.example/hook",
      secret: "whsec_other",
      eventTypes: [],
      active: false,
      createdAt,
    });

    expect(await store.listEndpoints("tenant_a")).toHaveLength(1);
    expect(await store.listEndpoints("tenant_b")).toHaveLength(1);

    await store.deleteEndpoint("whe_1");
    expect(await store.getEndpoint("whe_1")).toBeNull();
  });

  it("persists messages and records delivery attempts with resolved tenantId", async () => {
    const { prisma, attempts } = createMockPrisma();
    const store = new PrismaWebhookStateStore(prisma);

    const timestamp = "2026-12-06T12:01:00.000Z";
    await store.saveMessage({
      id: "msg_1",
      tenantId: "tenant_a",
      eventType: "user.created",
      payload: { userId: "usr_1" },
      timestamp,
    });

    expect(await store.getMessage("msg_1")).toEqual({
      id: "msg_1",
      tenantId: "tenant_a",
      eventType: "user.created",
      payload: { userId: "usr_1" },
      timestamp,
    });

    const attemptedAt = "2026-12-06T12:01:02.000Z";
    await store.recordAttempt({
      id: "del_1",
      messageId: "msg_1",
      endpointId: "whe_1",
      status: "pending",
      statusCode: null,
      response: null,
      attemptNumber: 1,
      nextRetryAt: null,
      attemptedAt,
    });

    await store.recordAttempt({
      id: "del_1",
      messageId: "msg_1",
      endpointId: "whe_1",
      status: "success",
      statusCode: 200,
      response: "ok",
      attemptNumber: 1,
      nextRetryAt: null,
      attemptedAt,
    });

    expect(attempts.get("del_1")?.tenantId).toBe("tenant_a");
    expect(await store.listAttempts("msg_1")).toEqual([
      {
        id: "del_1",
        messageId: "msg_1",
        endpointId: "whe_1",
        status: "success",
        statusCode: 200,
        response: "ok",
        attemptNumber: 1,
        nextRetryAt: null,
        attemptedAt,
      },
    ]);
  });

  it("rejects delivery attempts referencing an unknown message and endpoint", async () => {
    const { prisma } = createMockPrisma();
    const store = new PrismaWebhookStateStore(prisma);

    await expect(
      store.recordAttempt({
        id: "del_orphan",
        messageId: "msg_missing",
        endpointId: "whe_missing",
        status: "failed",
        statusCode: 500,
        response: "boom",
        attemptNumber: 1,
        nextRetryAt: null,
        attemptedAt: "2026-12-06T12:01:02.000Z",
      }),
    ).rejects.toThrow(/Cannot record webhook delivery attempt/);
  });
});
